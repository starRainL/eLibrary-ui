<template>
  <!-- 现在这个页面只负责右侧聊天主区（详情）；左侧会话栏常驻于 ChatLayout.vue → SidebarChat.vue -->
  <section class="chat-main">
    <!-- 无选中会话 -->
    <div v-if="!currentSession" class="chat-empty-state">
      <div class="empty-big-illustration">
        <div class="chat-icons-stack">
          <el-icon class="icon-1"><ChatDotRound /></el-icon>
          <el-icon class="icon-2"><Message /></el-icon>
          <el-icon class="icon-3"><Promotion /></el-icon>
        </div>
      </div>
      <h3 class="empty-title">选择一个会话开始聊天</h3>
      <p class="empty-desc">从左侧会话列表选择好友，或通过「我的好友」直接发起私聊</p>
      <div class="empty-deco-circles">
        <span class="dot dot-1"></span>
        <span class="dot dot-2"></span>
        <span class="dot dot-3"></span>
      </div>
    </div>

      <!-- 有选中会话 -->
      <template v-else>
        <!-- 会话头部 -->
        <header class="chat-header-bar">
          <div class="chat-header-left">
            <el-avatar :size="38" :src="getOtherAvatar(currentSession)">
              {{ getInitial(getOtherNickname(currentSession)) }}
            </el-avatar>
            <div class="chat-header-info">
              <span class="chat-header-name">{{ getOtherNickname(currentSession) }}</span>
              <span class="chat-header-sub">
                <span class="status-dot-small online"></span>
                {{ currentSession.type === 1 ? '私聊' : '客服会话' }}
              </span>
            </div>
          </div>
          <div class="chat-header-actions">
            <button class="header-action-btn" @click="loadMoreMessages" title="加载更多">
              <el-icon><Refresh /></el-icon>
            </button>
            <button class="header-action-btn close-btn" @click="handleCloseSession" title="关闭会话">
              <el-icon><Close /></el-icon>
            </button>
          </div>
        </header>

        <!-- 消息区 -->
        <div ref="messagesContainerRef" class="messages-container" @scroll="handleMessagesScroll">
          <!-- 加载更早 -->
          <div v-if="hasMoreMessages" class="load-more-trigger">
            <button v-if="!messagesLoading" class="load-more-btn" @click="loadMoreMessages">
              <el-icon><ArrowUp /></el-icon>
              加载更多消息
            </button>
            <el-icon v-else class="loading-icon spin"><Loading /></el-icon>
          </div>

          <div v-if="messages.length === 0 && !messagesLoading" class="no-message-hint">
            <el-icon class="hint-icon"><MagicStick /></el-icon>
            <span>你们还没有消息，来打个招呼吧~</span>
          </div>

          <!-- 消息气泡列表 -->
          <div
              v-for="msg in messages"
              :key="msg.messageId"
              class="message-row"
              :class="{self: msg.isSelf, withdrawn: msg.withdrawn === 1}"
          >
            <!-- 头像（自己和对方都显示） -->
            <div class="msg-avatar-slot">
              <el-avatar :size="36" :src="msg.isSelf ? currentAvatar : msg.senderAvatar">
                {{ getInitial(msg.isSelf ? currentNickname : msg.senderNickname) }}
              </el-avatar>
            </div>

            <!-- 消息气泡 + 操作 -->
            <div class="msg-content-block">
              <!-- 悬浮操作栏 -->
              <div v-if="msg.isSelf && msg.withdrawn !== 1" class="msg-action-bar">
                <button
                    v-if="canWithdraw(msg)"
                    class="msg-action-btn withdraw-btn"
                    @click="handleWithdraw(msg)"
                    title="撤回消息"
                >
                  <el-icon><RefreshLeft /></el-icon>
                </button>
              </div>

              <!-- 气泡 -->
              <div class="msg-bubble" :class="getBubbleClass(msg)">
                <!-- 普通文本消息（messageType=1 是文本） -->
                <template v-if="msg.withdrawn !== 1 && msg.messageType === 1">
                  <span v-html="renderContent(msg.content)"></span>
                </template>

                <!-- 撤回消息 -->
                <template v-else-if="msg.withdrawn === 1">
                  <span class="withdrawn-text">
                    <el-icon><Warning /></el-icon>
                    {{ msg.isSelf ? '你撤回了一条消息' : '对方撤回了一条消息' }}
                  </span>
                </template>

                <!-- 系统消息 -->
                <template v-else>
                  <span>{{ msg.content }}</span>
                </template>
              </div>

              <!-- 发送时间 -->
              <div class="msg-time">{{ formatMessageTime(msg.createTime) }}</div>
            </div>
          </div>

          <!-- 滚动锚点 -->
          <div ref="bottomAnchorRef"></div>
        </div>

        <!-- 输入区 -->
        <footer class="message-input-area">
          <div class="input-toolbar">
            <button class="toolbar-btn" @click="insertEmoji('😊')">😊</button>
            <button class="toolbar-btn" @click="insertEmoji('❤️')">❤️</button>
            <button class="toolbar-btn" @click="insertEmoji('👍')">👍</button>
            <button class="toolbar-btn" @click="insertEmoji('😂')">😂</button>
            <button class="toolbar-btn" @click="insertEmoji('🙏')">🙏</button>
          </div>

          <div class="input-main">
            <textarea
                v-model="inputContent"
                class="message-textarea"
                placeholder="输入消息，按 Enter 发送，Shift+Enter 换行..."
                rows="2"
                @keydown="handleTextareaKeydown"
                @focus="handleInputFocus"
            ></textarea>
            <div class="send-area">
              <span class="char-count">{{ inputContent.length }}/500</span>
              <button
                  class="send-btn"
                  :disabled="!canSend || sending"
                  @click="handleSendMessage"
              >
                <el-icon v-if="!sending"><Promotion /></el-icon>
                <el-icon v-else class="spin"><Loading /></el-icon>
                <span>{{ sending ? '发送中...' : '发送' }}</span>
              </button>
            </div>
          </div>
        </footer>
      </template>
    </section>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ChatDotRound, Search, Warning, Message, Promotion, Refresh, Close,
  ArrowUp, Loading, MagicStick, RefreshLeft
} from '@element-plus/icons-vue'
import { useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user.js'
import { useChatSessionStore } from '@/stores/chatSession.js'
import { chatAPI } from '@/api/chat.js'
import { subscribeResponse, publish } from '@/utils/chatStomp.js'

const route = useRoute()
const userStore = useUserStore()
const store = useChatSessionStore()

/**
 * 通知外层 Layout 重置布局坐标。
 * 5173 实测：点击会话后 body.scrollTop=55.65 + layout-container.scrollTop=25.04，
 * 叠加导致紫 header 被向上裁出视窗 80.7px。每次会话切换都通知 Layout 兜底归零。
 * Layout.vue 端有 MutationObserver+rAF 双保险，这里派发的事件是"关键时间点再加固"。
 */
const _emitLayoutReset = () => {
  try {
    if (typeof window !== 'undefined' && window.dispatchEvent && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(new CustomEvent('chat:layout-reset'))
    }
  } catch (_) { /* ignore */ }
}

// 会话/选中状态：来自共享 store
const currentSessionId = computed(() => store.currentSessionId)
const currentSession = computed(() => store.currentSession)

// ===================== 状态：消息区域（仅 ChatSession 独有，不需要共享）=====================

const messages = ref([])
const messagesLoading = ref(false)
const hasMoreMessages = ref(false)
const cursorBeforeId = ref(null)
const BATCH_SIZE = 20

const messagesContainerRef = ref(null)
const bottomAnchorRef = ref(null)

const inputContent = ref('')
const sending = ref(false)

let unsubscribeResponse = null
let _windowHandlerMsgNew = null
let _windowHandlerWithdrawn = null

// ===================== 派生计算 =====================
const currentAvatar = computed(() => userStore.userInfo?.avatar || '')
const currentNickname = computed(() => userStore.userInfo?.nickName || userStore.userInfo?.username || '我')

const canSend = computed(() => {
  const text = (inputContent.value || '').trim()
  return text.length > 0 && text.length <= 500
})

// 快捷调用 store 上已有的 helper
const getOtherAvatar = store.getOtherAvatar
const getOtherNickname = store.getOtherNickname
const getInitial = store.getInitial

// ===================== 加载 / 切换消息 =====================

/**
 * 加载历史消息（游标分页）
 * @param {boolean} scrollToBottom 加载后是否滚到底部
 */
const loadMessages = async (scrollToBottom = true) => {
  if (!store.currentSessionId) return
  messagesLoading.value = true
  try {
    const params = { pageSize: BATCH_SIZE }
    if (cursorBeforeId.value) params.beforeId = cursorBeforeId.value
    const list = await chatAPI.listMessages(store.currentSessionId, params) || []
    hasMoreMessages.value = list.length >= BATCH_SIZE
    if (list.length > 0) cursorBeforeId.value = list[0].messageId
    if (scrollToBottom) {
      messages.value = list
      await nextTick()
      scrollToBottomFn()
    } else {
      const container = messagesContainerRef.value
      const oldScrollHeight = container ? container.scrollHeight : 0
      messages.value = [...list, ...messages.value]
      await nextTick()
      if (container) container.scrollTop = container.scrollHeight - oldScrollHeight
    }
  } catch (error) {
    console.error('加载消息失败', error)
    hasMoreMessages.value = false
  } finally {
    messagesLoading.value = false
  }
}

const loadMoreMessages = () => {
  if (!hasMoreMessages.value || messagesLoading.value) return
  loadMessages(false)
}

/**
 * 切换到某个会话：
 *   store 负责 currentSessionId / 标记已读；这里负责清空旧消息+加载新消息。
 *   Sidebar 点击、好友管理跳转、URL query.sessionId 都会间接进到这里。
 */
const switchSession = async (sessionId, { scrollBottom = true } = {}) => {
  messages.value = []
  cursorBeforeId.value = null
  hasMoreMessages.value = true
  await store.selectSessionById(sessionId)
  await loadMessages(scrollBottom)
  // ★ 会话加载完成：通知 Layout 把 4 个关键 scrollTop 钉回 0（Layout 端 MO+rAF 也在跑，这里是额外加固）
  nextTick(() => _emitLayoutReset())
}

// 监听 store.currentSessionId 的变化（侧边栏点击 / 任何地方改 currentSessionId → 右侧自动切）
let _lastWatchedId = null
watch(
    () => store.currentSessionId,
    (newId) => {
      if (newId === _lastWatchedId) return
      if (newId == null) {
        messages.value = []
        cursorBeforeId.value = null
        hasMoreMessages.value = false
        _lastWatchedId = null
        // ★ 关闭会话（回到空态）：同样派发 reset，防从"有消息→空态"切换时锚点被改掉
        nextTick(() => _emitLayoutReset())
        return
      }
      _lastWatchedId = newId
      // switchSession 内部已经在 load 完成后派发了 reset
      switchSession(newId).catch(e => console.error('切换会话失败', e))
    },
    { immediate: false }
)

// ===================== 发送 / 追加消息 =====================

const handleTextareaKeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    handleSendMessage()
  }
}

const handleSendMessage = async () => {
  if (!canSend.value || !store.currentSessionId) return
  sending.value = true
  const content = inputContent.value.trim()
  const sessionId = store.currentSessionId
  try {
    const ok = publish('/app/chat/sendMessage', { sessionId, content })
    if (!ok) {
      const msgVO = await chatAPI.sendMessage({ sessionId, content })
      if (msgVO) appendMessage(msgVO)
    }
    inputContent.value = ''
  } catch (error) {
    console.error('发送消息失败', error)
    ElMessage.error('发送失败，请重试')
  } finally {
    sending.value = false
  }
}

const appendMessage = (msgVO) => {
  if (!msgVO || !msgVO.messageId) return
  const sid = Number(msgVO.sessionId)
  if (sid && Number(store.currentSessionId) !== sid) return
  const exist = messages.value.find(m => m.messageId === msgVO.messageId)
  if (!exist) {
    messages.value.push(msgVO)
    nextTick(() => scrollToBottomFn())
  }
  // 同步更新侧栏会话卡片预览
  const sess = store.sessions.find(s => s.sessionId === sid)
  if (sess) {
    sess.lastMessageContent = msgVO.content
    sess.lastMessageTime = msgVO.createTime
  }
}

const insertEmoji = (emoji) => { inputContent.value = (inputContent.value || '') + emoji }

// ===================== 撤回 =====================

const canWithdraw = (msg) => {
  if (!msg || !msg.createTime) return false
  const sendTimeMs = new Date(String(msg.createTime).replace('T', ' ')).getTime()
  return (Date.now() - sendTimeMs) < 5 * 60 * 1000
}

const handleWithdraw = (msg) => {
  ElMessageBox.confirm('确定撤回这条消息吗？', '撤回消息', {
    confirmButtonText: '确定撤回', cancelButtonText: '取消', type: 'warning'
  }).then(async () => {
    try {
      await chatAPI.withdrawMessage(msg.messageId)
      ElMessage.success('已撤回')
      msg.withdrawn = 1
      msg.content = null
    } catch (error) {
      console.error('撤回失败', error)
    }
  }).catch(() => {})
}

// ===================== 关闭会话 =====================

const handleCloseSession = () => {
  if (!store.currentSessionId) return
  const nickname = store.currentSession ? store.getOtherNickname(store.currentSession) : ''
  ElMessageBox.confirm(
      `确定关闭与「${nickname || '对方'}」的会话吗？历史消息不会丢失。`,
      '关闭会话',
      { confirmButtonText: '确定关闭', cancelButtonText: '取消', type: 'warning' }
  ).then(async () => {
    try {
      await chatAPI.closeSession(store.currentSessionId)
      store.clearCurrentSession()
      messages.value = []
      cursorBeforeId.value = null
      hasMoreMessages.value = false
      await store.refreshSessions()
    } catch (error) {
      console.error('关闭会话失败', error)
    }
  }).catch(() => {})
}

// ===================== STOMP 响应（发送成功回传） =====================

const onResponse = (data) => {
  if (typeof data === 'string') return
  if (data && data.messageId) appendMessage(data)
}

// ===================== Window 自定义事件（store 收到 notify 后派发）=====================

const onWindowMsgNew = (e) => {
  const payload = e.detail
  if (!payload) return
  // 其他会话：不处理，侧栏会自动刷新；当前会话：插入这条消息并置已读
  const sid = Number(payload.sessionId)
  if (sid && Number(store.currentSessionId) === sid) {
    appendMessage(payload)
    chatAPI.markAsRead(sid).catch(() => {})
    const sess = store.sessions.find(s => s.sessionId === sid)
    if (sess) sess.unreadCount = 0
  }
}
const onWindowMsgWithdrawn = (e) => {
  const payload = e.detail
  if (!payload) return
  // payload: {messageId, sessionId?}
  const msgId = payload.messageId || payload.bizId
  const msg = messages.value.find(m => m.messageId === msgId)
  if (msg) { msg.withdrawn = 1; msg.content = null }
}

// ===================== 工具函数 =====================

const formatSessionTime = (timeStr) => {
  if (!timeStr) return ''
  const t = new Date(String(timeStr).replace('T', ' '))
  if (isNaN(t.getTime())) return ''
  const now = new Date()
  const sameDay = t.toDateString() === now.toDateString()
  const yest = new Date(now.getTime() - 86400000)
  const isYest = t.toDateString() === yest.toDateString()
  const pad = (n) => n.toString().padStart(2, '0')
  if (sameDay) return `${pad(t.getHours())}:${pad(t.getMinutes())}`
  if (isYest) return '昨天'
  return `${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
}
const formatMessageTime = (timeStr) => {
  if (!timeStr) return ''
  const t = new Date(String(timeStr).replace('T', ' '))
  if (isNaN(t.getTime())) return ''
  const now = new Date()
  const sameDay = t.toDateString() === now.toDateString()
  const pad = (n) => n.toString().padStart(2, '0')
  if (sameDay) return `${pad(t.getHours())}:${pad(t.getMinutes())}`
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}`
}
const getBubbleClass = (msg) => ({
  'bubble-self': msg.isSelf && msg.withdrawn !== 1,
  'bubble-other': !msg.isSelf && msg.withdrawn !== 1,
  'bubble-withdrawn': msg.withdrawn === 1
})
const renderContent = (content) => {
  if (!content) return ''
  return escapeHtml(content).replace(/\n/g, '<br/>')
}
const escapeHtml = (s) => s
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;')

const scrollToBottomFn = () => {
  if (bottomAnchorRef.value) {
    bottomAnchorRef.value.scrollIntoView({ behavior: 'smooth' })
  } else if (messagesContainerRef.value) {
    messagesContainerRef.value.scrollTop = messagesContainerRef.value.scrollHeight
  }
}
const handleMessagesScroll = () => {}
const handleInputFocus = async () => {
  if (store.currentSessionId) {
    try { await chatAPI.markAsRead(store.currentSessionId) } catch (_) {}
  }
}

// ===================== 生命周期 =====================

onMounted(async () => {
  try {
    // 先确保 store 里会话数据已加载（SidebarChat 应该先加载了，但这里做个兜底）
    await store.loadSessions()
    // 加载好友备注（给页面昵称显示用，只会真的加载一次）
    try { await store.loadFriendRemarks() } catch (_) {}

    // 如果 URL 里有 sessionId（例如从好友管理点"发起私聊"过来），自动选中+加载
    const routeSid = Number(route.query.sessionId)
    if (routeSid) {
      await switchSession(routeSid)
    } else if (store.currentSessionId) {
      // 已经有选中的会话（刷新页面后 store 不持久化，一般为空，但防御性处理）
      await loadMessages(true)
    }

    // 订阅 STOMP send response（发送成功回传消息 VO）
    unsubscribeResponse = subscribeResponse(onResponse)

    // 注册 window 自定义事件（当前会话收到新消息 / 撤回）
    _windowHandlerMsgNew = onWindowMsgNew
    _windowHandlerWithdrawn = onWindowMsgWithdrawn
    window.addEventListener('chat:message-new', _windowHandlerMsgNew)
    window.addEventListener('chat:message-withdrawn', _windowHandlerWithdrawn)
  } catch (e) {
    console.error('[ChatSession] onMounted 初始化失败', e)
  } finally {
    // ★ 不管成功失败，首次进入页面初始化完成后都兜底派发一次（带 query.sessionId 直接进入尤其重要）
    nextTick(() => _emitLayoutReset())
  }
})

onUnmounted(() => {
  if (unsubscribeResponse) { unsubscribeResponse(); unsubscribeResponse = null }
  if (_windowHandlerMsgNew) {
    window.removeEventListener('chat:message-new', _windowHandlerMsgNew)
    _windowHandlerMsgNew = null
  }
  if (_windowHandlerWithdrawn) {
    window.removeEventListener('chat:message-withdrawn', _windowHandlerWithdrawn)
    _windowHandlerWithdrawn = null
  }
})
</script>

<style scoped>
/* 注：左侧会话栏的样式已全部移到 @/views/chat/SidebarChat.vue；
   本组件现在只负责右侧聊天主区（chat-main 及其子项）。*/

/* ============================================================
 * 右侧：聊天主区
 * ============================================================ */
.chat-main {
  /* 高度基准：父 ChatLayout.chat-body（flex:1，自身外层有 max-height:100% + min-height:0）
   * 必须同时写 height:100% + min-height:0，才能让大量消息不会把父 chat-body 顶长，
   * 进而不会把 content-shell 顶到 overflow 父 layout-main 的顶部边界。 */
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  background: #fafafa;   /* 浅灰白，和外层/侧栏白底过渡自然 */
}

/* ---- 空状态 ---- */
.chat-empty-state {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 32px 20px;
}

.empty-big-illustration {
  position: relative;
  width: 160px;
  height: 160px;
}

.chat-icons-stack {
  position: absolute;
  inset: 0;
  animation: float-stack 6s ease-in-out infinite;
}

@keyframes float-stack {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-12px) rotate(2deg); }
}

.icon-1, .icon-2, .icon-3 {
  position: absolute;
  font-size: 48px;
  filter: drop-shadow(0 4px 12px rgba(102, 126, 234, 0.3));
}

.icon-1 {
  color: #667eea;
  left: 20px; top: 40px;
  transform: rotate(-10deg);
}

.icon-2 {
  color: #764ba2;
  left: 60px; top: 20px;
  transform: rotate(5deg);
  font-size: 56px;
}

.icon-3 {
  color: #f093fb;
  left: 80px; top: 60px;
  transform: rotate(12deg);
  font-size: 40px;
}

.empty-title {
  font-size: 20px;
  font-weight: 700;
  color: #303133;
  margin: 8px 0 0;
}

.empty-desc {
  font-size: 14px;
  color: #909399;
  margin: 0;
}

.empty-deco-circles {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.empty-deco-circles .dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  animation: bounce-dot 1.4s ease-in-out infinite;
}

.dot-1 { background: #667eea; animation-delay: 0s; }
.dot-2 { background: #764ba2; animation-delay: 0.2s; }
.dot-3 { background: #f093fb; animation-delay: 0.4s; }

@keyframes bounce-dot {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.5; }
  40% { transform: scale(1.1); opacity: 1; }
}

/* ---- 会话头部栏 ---- */
.chat-header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 22px;
  background: white;
  border-bottom: 1px solid #ebeef5;
  box-shadow: 0 1px 4px rgba(0,0,0,0.03);
  flex-shrink: 0;
}

.chat-header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.chat-header-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.chat-header-name {
  font-size: 16px;
  font-weight: 700;
  color: #303133;
}

.chat-header-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #909399;
}

.status-dot-small {
  width: 6px; height: 6px;
  border-radius: 50%;
}

.status-dot-small.online {
  background: #4ade80;
  box-shadow: 0 0 6px rgba(74, 222, 128, 0.6);
}

.chat-header-actions {
  display: flex;
  gap: 8px;
}

.header-action-btn {
  width: 34px; height: 34px;
  border: none;
  border-radius: 10px;
  background: #f5f7fa;
  color: #606266;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
}

.header-action-btn:hover {
  background: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.header-action-btn.close-btn:hover {
  background: rgba(245, 87, 108, 0.1);
  color: #f5576c;
}

/* ---- 消息区 ---- */
.messages-container {
  flex: 1;
  max-height: 100%;
  overflow-y: auto;
  padding: 20px 28px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 0;     /* flex-col 内允许收缩，否则子项多会把容器顶长 */
  scrollbar-width: thin;
  scrollbar-color: rgba(102, 126, 234, 0.3) transparent;
}

/* 加载更多 */
.load-more-trigger {
  display: flex;
  justify-content: center;
  padding: 4px 0 12px;
}

.load-more-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 16px;
  border: 1px dashed rgba(102, 126, 234, 0.4);
  border-radius: 20px;
  background: white;
  color: #667eea;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.load-more-btn:hover {
  background: rgba(102, 126, 234, 0.06);
  border-color: #667eea;
}

.loading-icon {
  font-size: 20px;
  color: #667eea;
}

.loading-icon.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 没消息提示 */
.no-message-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 60px 20px;
  color: #c0c4cc;
  font-size: 13px;
}

.hint-icon {
  font-size: 20px;
  color: #f093fb;
}

/* ============================================================
 * 消息行 — 关键修复：头像和气泡对齐
 * ============================================================ */
.message-row {
  display: flex;
  gap: 8px;
  align-items: flex-start;  /* 改为 top 对齐，头像和气泡顶部平齐 */
  animation: msg-appear 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
}

@keyframes msg-appear {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.message-row.self {
  flex-direction: row-reverse;
}

.msg-avatar-slot {
  flex-shrink: 0;
  width: 36px;
  display: flex;
  align-items: flex-start;
  padding-top: 2px;
}

/* 消息气泡 + 操作 */
.msg-content-block {
  max-width: 68%;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.message-row.self .msg-content-block {
  align-items: flex-end;
}

.message-row:not(.self) .msg-content-block {
  align-items: flex-start;
}

/* 悬浮操作栏 */
.msg-action-bar {
  opacity: 0;
  transition: all 0.25s ease;
  display: flex;
  gap: 4px;
  min-height: 22px;
}

.message-row.self:hover .msg-action-bar {
  opacity: 1;
}

.msg-action-btn {
  width: 24px; height: 24px;
  border: none;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background: rgba(245, 166, 35, 0.1);
  color: #e6a23c;
  font-size: 12px;
  transition: all 0.25s;
}

.msg-action-btn:hover {
  background: #e6a23c;
  color: white;
  transform: scale(1.08);
}

/* 气泡 — 修复：降低 padding 减少高度 */
.msg-bubble {
  padding: 8px 12px;
  border-radius: 14px;
  font-size: 14px;
  line-height: 1.5;
  word-break: break-word;
  position: relative;
  transition: all 0.25s;
}

.bubble-other {
  background: white;
  color: #303133;
  border-top-left-radius: 4px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.04);
  border: 1px solid #f0f0f0;
}

.bubble-self {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-top-right-radius: 4px;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.25);
}

.bubble-withdrawn {
  background: rgba(144, 147, 153, 0.08);
  color: #909399;
  border-radius: 12px;
  font-size: 12px;
  font-style: italic;
  border: 1px dashed rgba(144, 147, 153, 0.3);
  padding: 6px 10px;
}

.withdrawn-text {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.withdrawn-text .el-icon {
  font-size: 12px;
}

/* 发送时间 */
.msg-time {
  font-size: 10px;
  color: #c0c4cc;
  padding: 0 4px;
}

/* ---- 输入区 ---- */
.message-input-area {
  background: white;
  border-top: 1px solid #ebeef5;
  padding: 10px 22px 14px;
  flex-shrink: 0;
}

.input-toolbar {
  display: flex;
  gap: 4px;
  padding: 4px 0 8px;
}

.toolbar-btn {
  width: 32px; height: 32px;
  border: none;
  border-radius: 8px;
  background: transparent;
  font-size: 18px;
  cursor: pointer;
  transition: all 0.25s;
}

.toolbar-btn:hover {
  background: #f5f7fa;
  transform: scale(1.15);
}

.input-main {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: #f5f7fa;
  border-radius: 14px;
  padding: 10px 12px;
  border: 2px solid transparent;
  transition: border-color 0.3s;
}

.input-main:focus-within {
  border-color: rgba(102, 126, 234, 0.35);
  background: white;
}

.message-textarea {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  resize: none;
  font-size: 14px;
  line-height: 1.5;
  color: #303133;
  font-family: inherit;
}

.message-textarea::placeholder {
  color: #c0c4cc;
}

.send-area {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.char-count {
  font-size: 11px;
  color: #c0c4cc;
}

.send-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 20px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}

.send-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 14px rgba(102, 126, 234, 0.45);
}

.send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.send-btn .spin {
  animation: spin 1s linear infinite;
}

/* 滚动条美化（仅右侧消息区） */
.messages-container::-webkit-scrollbar {
  width: 6px;
}
.messages-container::-webkit-scrollbar-thumb {
  background: rgba(102, 126, 234, 0.2);
  border-radius: 3px;
}
.messages-container::-webkit-scrollbar-thumb:hover {
  background: rgba(102, 126, 234, 0.4);
}

/* ============================================================
 * 响应式
 * ============================================================ */
@media (max-width: 768px) {
  .msg-content-block { max-width: 82%; }
}
</style>