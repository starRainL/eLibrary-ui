import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { chatAPI } from '@/api/chat.js'
import { friendAPI } from '@/api/friend.js'
import { subscribeNotify } from '@/utils/chatStomp.js'

/**
 * 私聊会话共享状态（Pinia）
 *
 *  用来解决「消息菜单栏不随路由改变」：
 *   - 左侧 Sidebar 提出来挂在 ChatLayout（外层），路由切换（私聊 ↔ 好友管理）不会重新挂卸载
 *   - ChatSession（右侧详情）和 Sidebar 共享这里的 sessions / currentSessionId / collapsed
 *   - STOMP 订阅统一在 store 的 ensure* 里做（只订阅一次），两边的 UI 都吃同一份响应式状态
 */
export const useChatSessionStore = defineStore('chatSession', () => {
  /* ================= 状态 ================= */

  /** 侧栏收缩 */
  const sidebarCollapsed = ref(false)

  /** 会话搜索关键字 */
  const sessionSearchKey = ref('')

  /** 会话列表 */
  const sessions = ref([])
  const sessionsLoading = ref(false)
  let sessionsLoadedOnce = false

  /**
   * 好友备注缓存（key = 对方 userId，value = 备注字符串，空/未备注时不存）
   *  由 loadFriendRemarks / refreshFriendRemarks 维护，给会话昵称显示用。
   */
  const friendRemarkMap = ref(Object.create(null))
  let friendRemarksLoadedOnce = false
  const friendRemarksLoading = ref(false)

  /** 当前选中的会话 ID（详情页读这个） */
  const currentSessionId = ref(null)
  const currentSession = computed(() =>
      sessions.value.find(s => s.sessionId === currentSessionId.value) || null
  )

  /* 订阅句柄追踪（key → unsubscribe 函数），避免重复订阅 */
  const _subscriptions = new Map()

  /* ================= 工具函数：对方 userId / 头像 / 昵称（优先备注） ================= */

  /** 取出会话里"对方"的 userId */
  const getOtherUserId = (session) => {
    if (!session) return null
    if (session.currentUserId === session.user1Id) return session.user2Id
    return session.user1Id
  }

  const getOtherAvatar = (session) => {
    if (!session) return ''
    if (session.currentUserId === session.user1Id) return session.user2Avatar || ''
    return session.user1Avatar || ''
  }

  /**
   * 显示昵称（要求 4：优先备注名 → 再对方昵称 → 再对方用户名）
   *  备注从 friendRemarkMap 里拿（根据对方 userId），未加载时降级为昵称。
   */
  const getOtherNickname = (session) => {
    if (!session) return '未知'
    const otherUid = getOtherUserId(session)
    const remark = otherUid != null ? friendRemarkMap.value[Number(otherUid)] : null
    if (remark && typeof remark === 'string' && remark.trim()) return remark.trim()

    if (session.currentUserId === session.user1Id) {
      return session.user2Nickname || session.user2Username || '未知用户'
    }
    return session.user1Nickname || session.user1Username || '未知用户'
  }
  const getInitial = (name) => {
    if (!name) return '?'
    const n = String(name).trim()
    return n.length ? n.charAt(0) : '?'
  }

  /* ================= 会话过滤 ================= */
  const filteredSessions = computed(() => {
    const key = (sessionSearchKey.value || '').toLowerCase()
    if (!key) return sessions.value
    return sessions.value.filter(s => {
      const display = getOtherNickname(s) || ''
      const rawNickOrUsername =
        s.currentUserId === s.user1Id
          ? (s.user2Nickname || s.user2Username || '')
          : (s.user1Nickname || s.user1Username || '')
      // 搜备注（命中即显） + 搜昵称/用户名 + 搜最近一条消息
      return display.toLowerCase().includes(key) ||
             rawNickOrUsername.toLowerCase().includes(key) ||
             (s.lastMessageContent || '').toLowerCase().includes(key)
    })
  })

  /* ================= 动作：加载会话列表（幂等） ================= */

  const loadSessions = async (force = false) => {
    if (!force && sessionsLoadedOnce && sessions.value.length > 0) return
    if (sessionsLoading.value) return
    sessionsLoading.value = true
    try {
      sessions.value = await chatAPI.listActiveSessions() || []
      sessionsLoadedOnce = true
    } catch (e) {
      console.error('[chatStore] 加载会话列表失败', e)
    } finally {
      sessionsLoading.value = false
    }
  }

  /** 强制刷新（例如关闭会话、HTTP发送后） */
  const refreshSessions = async () => {
    sessionsLoadedOnce = false
    await loadSessions(true)
  }

  /* ================= 备注：加载 / 刷新（好友列表里 friendRemark） ================= */

  const loadFriendRemarks = async (force = false) => {
    if (!force && friendRemarksLoadedOnce) return
    if (friendRemarksLoading.value) return
    friendRemarksLoading.value = true
    try {
      const list = (await friendAPI.listMyFriends()) || []
      const map = Object.create(null)
      for (const f of list) {
        // FriendVO：id/friendId 都是对方 userId（哪个有就用哪个）；friendRemark 是备注
        const uid = Number(f.friendUserId || f.userId || f.id || f.friendId)
        const remark = (f.friendRemark || f.remark || '').trim()
        if (!Number.isNaN(uid) && remark) map[uid] = remark
      }
      friendRemarkMap.value = map
      friendRemarksLoadedOnce = true
    } catch (e) {
      console.error('[chatStore] 加载好友备注失败', e)
    } finally {
      friendRemarksLoading.value = false
    }
  }

  const refreshFriendRemarks = () => {
    friendRemarksLoadedOnce = false
    return loadFriendRemarks(true)
  }

  /* ================= 动作：选中会话（含标记已读） ================= */

  /**
   * 选中会话（Sidebar 调它）。消息加载由 ChatSession 自己负责（它有 DOM refs 和消息缓存）
   * 这里仅做：切换 currentSessionId + 标记已读 + 更新 store 会话未读数
   */
  const selectSession = async (session) => {
    if (!session) return
    currentSessionId.value = session.sessionId
    try {
      if (session.unreadCount > 0) {
        await chatAPI.markAsRead(session.sessionId)
        session.unreadCount = 0
      }
    } catch (e) {
      console.error('[chatStore] 标记已读失败', e)
    }
  }

  /** 直接根据 sessionId 选中（例如从好友管理点"发起私聊"） */
  const selectSessionById = async (sessionId) => {
    if (!sessionId) return
    const sid = Number(sessionId)
    let session = sessions.value.find(s => s.sessionId === sid)
    if (!session) {
      // 会话列表里还没有，刷一次再找
      await refreshSessions()
      session = sessions.value.find(s => s.sessionId === sid)
    }
    if (session) {
      await selectSession(session)
    } else {
      // 仍找不到，也允许详情页直接按 sessionId 加载消息
      currentSessionId.value = sid
    }
  }

  const clearCurrentSession = () => {
    currentSessionId.value = null
  }

  /* ================= STOMP：共享的"会话/新消息"通知订阅（只订阅一次） ================= */

  /**
   * 处理通知数据（Sidebar 需要：未读 + 会话列表刷新；详情需要：消息追加。
   * 这里只做 store 侧能做的部分：会话列表刷新与未读计数。
   * 消息的具体追加交给 ChatSession（它有 messages 数组和 DOM refs），
   * 我们在 window 上 dispatch 一个自定义事件给 ChatSession 听。
   */
  const _onStoreNotify = async (data) => {
    try {
      switch (data?.type) {
        case 'chat_message_new': {
          // 不是当前会话 → 未读增加 → 刷新会话列表
          const payload = data.payload || data
          const sid = Number(payload.sessionId || data.sessionId)
          if (sid && sid !== currentSessionId.value) {
            await refreshSessions()
          } else {
            // 当前会话：触发自定义事件给 ChatSession；同时把 unread 置 0
            if (window) {
              window.dispatchEvent(new CustomEvent('chat:message-new', { detail: payload || data }))
            }
            const sess = sessions.value.find(s => s.sessionId === sid)
            if (sess) {
              sess.unreadCount = 0
              sess.lastMessageContent = payload.content
              sess.lastMessageTime = payload.createTime
            }
          }
          break
        }
        case 'chat_message_withdrawn': {
          const payload = data.payload || data
          if (window) {
            window.dispatchEvent(new CustomEvent('chat:message-withdrawn', { detail: payload }))
          }
          await refreshSessions()
          break
        }
        case 'chat_session_closed': {
          const payload = data.payload || data
          const sid = Number(payload.sessionId || data.sessionId)
          if (sid && currentSessionId.value === sid) clearCurrentSession()
          await refreshSessions()
          break
        }
        default:
          break
      }
    } catch (e) {
      console.error('[chatStore] notify handler error', e)
    }
  }

  /** 订阅 STOMP 会话相关通知（幂等，多次调用只订阅一次） */
  const ensureNotifySubscribed = () => {
    if (_subscriptions.has('notify')) return
    // 注意：chatStomp.subscribeNotify 只有一个参数 callback；
    //       STOMP 的实际 destination 订阅（/user/queue/notify）在 chatStomp.onConnect 里已经做了，
    //       这里只是把我们的回调加到分发集合里。
    const unsub = subscribeNotify(async (raw) => {
      // 不同版本 payload 可能是 data 本身或 data.data，兼容一下
      const payload = raw && typeof raw === 'object' && (raw.type || raw.data?.type)
        ? (raw.type ? raw : raw.data)
        : raw
      await _onStoreNotify(payload)
    })
    _subscriptions.set('notify', unsub)
  }

  /** 移除所有 store 发起的订阅（一般不调用，生命周期交给 ChatLayout） */
  const disposeSubscriptions = () => {
    for (const unsub of _subscriptions.values()) {
      try { if (typeof unsub === 'function') unsub() } catch (_) {}
    }
    _subscriptions.clear()
  }

  return {
    // state
    sidebarCollapsed,
    sessionSearchKey,
    sessions,
    sessionsLoading,
    friendRemarkMap,
    friendRemarksLoading,
    currentSessionId,
    currentSession,
    // getters / helpers
    filteredSessions,
    getOtherUserId,
    getOtherAvatar,
    getOtherNickname,
    getInitial,
    // actions
    loadSessions,
    refreshSessions,
    loadFriendRemarks,
    refreshFriendRemarks,
    selectSession,
    selectSessionById,
    clearCurrentSession,
    ensureNotifySubscribed,
    disposeSubscriptions,
  }
})
