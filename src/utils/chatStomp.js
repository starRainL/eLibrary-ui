import { Client } from '@stomp/stompjs'
import { useUserStore } from '@/stores/user.js'
import { ElNotification } from 'element-plus'

/**
 * 聊天 STOMP 连接工具
 * ---------------------------------------------------------------
 * 【与现有 websocket.js 的关系】
 *   - websocket.js：原生 WebSocket，连接 /ws/{userId}，处理借阅通知
 *   - chatStomp.js：STOMP 协议，连接 /stomp/chat，处理聊天实时消息
 *   两条连接独立运行，互不影响
 *
 * 【鉴权方式】
 *   连接时在 connectHeaders 带 Authorization: Bearer xxx
 *   后端 StompAuthChannelInterceptor 拦截 CONNECT 帧校验 JWT
 *
 * 【暴露能力】
 *   - connect()/disconnect()：连接管理
 *   - subscribeNotify(callback)：订阅 /user/queue/notify（通知类消息）
 *   - subscribeMessage(callback)：订阅 /user/queue/chat/response（发送响应）
 *   - publish(destination, body)：发送 STOMP 消息
 * ---------------------------------------------------------------
 */

let stompClient = null
let reconnectTimer = null

// 通知订阅回调集合（支持多页面同时订阅）
const notifyCallbacks = new Set()
// 发送响应订阅回调集合
const responseCallbacks = new Set()

/**
 * 建立 STOMP 连接
 * 登录后由 Layout.vue onMounted 调用
 */
export function connectChatStomp(){
    const userStore = useUserStore()
    if(!userStore.token){
        console.log('[ChatSTOMP] 未登录，跳过连接')
        return
    }
    if(stompClient && stompClient.active){
        console.log('[ChatSTOMP] 已有活跃连接，跳过')
        return
    }

    const wsProtocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${wsProtocol}//${location.host}/stomp/chat`

    stompClient = new Client({
        brokerURL: wsUrl,
        // 鉴权：复用登录 token
        connectHeaders: {
            Authorization: `Bearer ${userStore.token}`
        },
        // 心跳：30秒发心跳，60秒无响应判定断线
        heartbeatIncoming: 60000,
        heartbeatOutgoing: 30000,
        // 自动重连：5秒间隔，最多10次
        reconnectDelay: 5000,
        maxReconnectAttempts: 10,

        // 连接成功回调
        onConnect: () => {
            console.log('[ChatSTOMP] 连接成功')
            // 订阅通知队列（好友申请、新消息、撤回等）
            stompClient.subscribe('/user/queue/notify', (msg) => {
                const data = JSON.parse(msg.body)
                handleNotify(data)
            })
            // 订阅发送响应队列（消息发送成功确认）
            stompClient.subscribe('/user/queue/chat/response', (msg) => {
                const data = JSON.parse(msg.body)
                responseCallbacks.forEach(cb => {
                    try { cb(data) } catch(e) { console.error('[ChatSTOMP]response回调异常', e) }
                })
            })
        },

        // STOMP 错误帧（如鉴权失败）
        onStompError: (frame) => {
            console.error('[ChatSTOMP] STOMP错误', frame.headers['message'])
            ElNotification.error({
                title: '聊天服务连接失败',
                message: frame.headers['message'] || '请重新登录',
                duration: 5000
            })
        },

        // WebSocket 错误
        onWebSocketError: (event) => {
            console.error('[ChatSTOMP] WebSocket错误', event)
        },

        // 连接断开
        onDisconnect: () => {
            console.log('[ChatSTOMP] 连接断开')
        }
    })

    stompClient.activate()
}

/**
 * 关闭 STOMP 连接
 * 退出登录时由 Layout.vue onUnmounted 调用
 */
export function disconnectChatStomp(){
    if(stompClient){
        stompClient.deactivate()
        stompClient = null
    }
    notifyCallbacks.clear()
    responseCallbacks.clear()
    if(reconnectTimer){
        clearTimeout(reconnectTimer)
        reconnectTimer = null
    }
}

/**
 * 发送 STOMP 消息
 * @param {string} destination 目的地（如 '/app/chat/sendMessage'）
 * @param {Object} body 消息体（会被 JSON.stringify）
 */
export function publish(destination, body){
    if(!stompClient || !stompClient.active){
        console.warn('[ChatSTOMP] 未连接，无法发送消息')
        return false
    }
    stompClient.publish({
        destination,
        body: JSON.stringify(body)
    })
    return true
}

/**
 * 订阅通知消息（好友申请、新消息、撤回等）
 * @param {Function} callback 回调函数，参数为 WsMessage 对象
 * @returns {Function} 取消订阅函数
 */
export function subscribeNotify(callback){
    notifyCallbacks.add(callback)
    return () => notifyCallbacks.delete(callback)
}

/**
 * 订阅发送响应（消息发送成功确认）
 * @param {Function} callback 回调函数
 * @returns {Function} 取消订阅函数
 */
export function subscribeResponse(callback){
    responseCallbacks.add(callback)
    return () => responseCallbacks.delete(callback)
}

/* ================================================================
 * 内部：通知消息分发
 * ================================================================
 * 根据通知 type 弹出 ElNotification，并触发订阅回调
 * 页面通过 subscribeNotify 注册回调，做更细致的处理（如刷新列表）
 */
function handleNotify(data){
    // 1. 弹通知提示（好友申请/同意/拒绝等需要提示用户）
    const notifyType = getNotifyType(data.type)
    if(notifyType){
        ElNotification({
            title: data.title || '新消息',
            message: data.content || '',
            type: notifyType,
            duration: 5000,
            position: 'top-right'
        })
    }

    // 2. 触发页面订阅回调（用于刷新列表、追加消息等）
    notifyCallbacks.forEach(cb => {
        try { cb(data) } catch(e) { console.error('[ChatSTOMP]notify回调异常', e) }
    })
}

/**
 * 通知类型 → ElNotification 类型映射
 * 聊天消息类（chat_message_new/withdrawn）不弹通知，由页面自行处理（避免打扰）
 */
function getNotifyType(type){
    switch(type){
        case 'friend_request':   return 'info'
        case 'friend_accept':    return 'success'
        case 'friend_reject':    return 'warning'
        case 'friend_removed':   return 'info'
        // 聊天消息不弹通知（页面内直接显示）
        case 'chat_message_new':         return null
        case 'chat_message_withdrawn':   return null
        default: return 'info'
    }
}