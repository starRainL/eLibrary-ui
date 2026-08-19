import {useUserStore} from "@/stores/user.js";
import {ElNotification} from "element-plus";
import {authAPI} from "@/api/auth.js";

let ws = null
let reconnectTimer = null
let reconnectCount = 0
const MAX_RECONNECT = 10
const RECONNECT_INTERVAL = 5000
const HEARTBEAT_INTERVAL = 30000
const PONG_TIMEOUT = 60000
let heartbeatTimer = null
let pongTimeoutTimer = null

// 关键修复：标记下一次 close 是否为"客户端主动关闭"，防止误触发重连
let intentionalClose = false
// 关键修复：并发调用 connectWebSocket 的去重 Promise
let pendingConnectPromise = null

const messageListeners = []

/**
 * 建立 WebSocket 连接
 * 【新增】并发调用守卫，避免同时建多条连接
 */
export async function connectWebSocket(){
    const userStore = useUserStore()
    if(!userStore.token || !userStore.userInfo?.id){
        logWs('未登录，跳过WebSocket连接')
        return
    }
    if(pendingConnectPromise){
        logWs('已有正在建立的连接，等待其完成')
        return pendingConnectPromise
    }
    // 已有连接，先干净关闭
    if(ws){
        logWs('已有连接，先关闭旧连接')
        intentionalClose = true
        closeWebSocket(false)
        intentionalClose = false
    }
    pendingConnectPromise = _doConnect(userStore).finally(()=>{
        pendingConnectPromise = null
    })
    return pendingConnectPromise
}

async function _doConnect(userStore){
    try{
        const userId = userStore.userInfo.id
        const ticket = await fetchWsTicket()
        if(!ticket){
            logWs('获取ticket失败，稍后重连')
            scheduleReconnect()
            return
        }
        const wsProtocol = location.protocol==='https:'?'wss:':'ws:'
        const wsUrl = `${wsProtocol}//${location.host}/ws/${userId}?ticket=${encodeURIComponent(ticket)}`
        logWs(`开始连接:${wsUrl}`)

        // 关键修复：保存到局部变量，回调引用局部 socket，避免 ws 被覆盖后回调错乱
        const socket = new WebSocket(wsUrl)
        ws = socket

        socket.onopen = () => {
            if(socket !== ws) return   // 过期连接的回调，忽略
            logWs('连接成功')
            reconnectCount = 0
            startHeartbeat(socket)
        }
        socket.onmessage = (event) => handleMessage(event, socket)
        socket.onclose = (event) => {
            if(socket !== ws) return
            logWs(`连接关闭:code=${event.code}`)
            stopHeartbeat()
            ws = null

            // 情况1：客户端主动关闭（intentionalClose=true），不重连
            if(intentionalClose){
                logWs('客户端主动关闭，不重连')
                return
            }
            // 情况2：服务端用 1001(GOING_AWAY) 替换旧连接，不重连
            if(event.code === 1001){
                logWs('被服务端替换，跳过重连')
                return
            }
            // 其他情况，正常重连
            scheduleReconnect()
        }
        socket.onerror = (error) => {
            if(socket !== ws) return
            console.error('[WS] 连接错误', error)
        }
    }catch (e) {
        console.error('[WS]创建连接异常', e)
        scheduleReconnect()
    }
}

/**
 * 关闭 WebSocket 连接
 * @param {boolean} allowReconnect false=用户主动关闭,不许自动重连（退出登录用）
 */
export function closeWebSocket(allowReconnect = false){
    stopHeartbeat()
    if(reconnectTimer){
        clearTimeout(reconnectTimer)
        reconnectTimer = null
    }
    if(!allowReconnect){
        reconnectCount = 0
    }
    const socket = ws
    ws = null
    pendingConnectPromise = null
    if(socket){
        try{
            socket.onopen = null
            socket.onmessage = null
            socket.onerror = null
            socket.onclose = null
            socket.close()
        }catch(e){}
    }
}

// ==================== 生命周期回调 ====================
function handleMessage(event, socket){
    if(socket !== ws) return
    const raw = String(event.data || '').trim()
    if (raw.charAt(0) !== '{' && raw.charAt(0) !== '[') {
        logWs(`收到非JSON控制帧，忽略:${raw}`)
        return
    }
    let msg
    try {
        msg = JSON.parse(raw)
    } catch (e) {
        console.error('[WS] 消息解析失败', e, '原始内容:', raw)
        return
    }
    switch ((msg.type || '').toUpperCase()) {
        case 'PONG':
            resetPongTimeout(socket)
            return
        case 'BORROW_APPLY':
        case 'AUDIT_PASS':
        case 'AUDIT_REJECT':
        case 'OVERDUE':
        case 'RETURN':
        default:
            logWs(`收到消息:${msg.type}-${msg.title}`)
            const type = getNotificationType(msg.type)
            ElNotification({
                title: msg.title,
                message: msg.content,
                type: type,
                duration: 5000,
                position: 'top-right',
                onClick: () => handleNotificationClick(msg)
            })
            messageListeners.forEach(cb => {
                try { cb(msg) }
                catch (e) { console.error('[WS]listener异常', e) }
            })
            return
    }
}

// ==================== 重连机制 ====================
function scheduleReconnect(){
    if(reconnectCount >= MAX_RECONNECT){
        logWs(`已达到最大重连次数(${MAX_RECONNECT}),停止重连`)
        return
    }
    if(reconnectTimer) return
    reconnectCount++
    logWs(`准备第${reconnectCount}次重连,${RECONNECT_INTERVAL/1000}秒后...`)
    reconnectTimer = setTimeout(()=>{
        reconnectTimer = null
        connectWebSocket()
    }, RECONNECT_INTERVAL)
}

// ==================== 心跳保活 ====================
function startHeartbeat(socket){
    stopHeartbeat()
    heartbeatTimer = setInterval(()=>{
        if(socket !== ws){ stopHeartbeat(); return }
        if(socket.readyState === WebSocket.OPEN){
            try{
                const ping = {type:"PING",title:null,content:null,bizId:null}
                socket.send(JSON.stringify(ping))
            }catch (e) {
                console.warn('[WS] 发送心跳失败', e)
            }
        }
    }, HEARTBEAT_INTERVAL)
    resetPongTimeout(socket)
}

function stopHeartbeat(){
    if(heartbeatTimer){
        clearInterval(heartbeatTimer)
        heartbeatTimer = null
    }
    if(pongTimeoutTimer){
        clearTimeout(pongTimeoutTimer)
        pongTimeoutTimer = null
    }
}

function resetPongTimeout(socket){
    clearTimeout(pongTimeoutTimer)
    pongTimeoutTimer = setTimeout(()=>{
        if(socket !== ws) return
        logWs('心跳超时(60秒未收到PONG)，判定断线')
        try{ socket.close() }catch(e){}
    }, PONG_TIMEOUT)
}

// ==================== 页面订阅机制 ====================
export function onMessage(callback) {
    messageListeners.push(callback)
    return () => {
        const idx = messageListeners.indexOf(callback)
        if (idx > -1) messageListeners.splice(idx, 1)
    }
}

// ==================== 工具方法 ====================
async function fetchWsTicket(){
    try{
        const data =await authAPI.getWsTicket()
        return data.ticket
    }catch(e){
        console.error('[WS]HTTP换ticket异常',e)
        return null
    }
}

function getNotificationType(type){
    switch(type){
        case 'BORROW_APPLY': return 'warning'
        case 'AUDIT_PASS':   return 'success'
        case 'AUDIT_REJECT': return 'error'
        case 'OVERDUE':      return 'error'
        case 'RETURN':       return 'success'
        default:             return 'info'
    }
}

function handleNotificationClick(msg){
    logWs(`点击通知:${msg.bizId}`)
}

function logWs(msg){
    console.log(`%c[WS] ${msg}`,'color:#667eee;font-weight:bold')
}