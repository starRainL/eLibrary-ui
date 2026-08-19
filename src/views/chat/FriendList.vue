<template>
  <div class="friend-page">
    <!-- ========== 顶部统计区 ========== -->
    <div class="hero-section">
      <div class="hero-bg-decoration">
        <div class="floating-circle circle-1"></div>
        <div class="floating-circle circle-2"></div>
        <div class="floating-circle circle-3"></div>
      </div>
      <div class="hero-content">
        <div class="hero-left">
          <div class="hero-title">
            <el-icon class="hero-icon"><UserFilled /></el-icon>
            <span>好友管理</span>
          </div>
          <p class="hero-subtitle">管理你的好友列表与申请消息</p>
        </div>
        <div class="hero-stats">
          <div class="stat-item">
            <div class="stat-number">{{ friends.length }}</div>
            <div class="stat-label">好友</div>
          </div>
          <div class="stat-divider"></div>
          <div class="stat-item">
            <div class="stat-number highlight">{{ pendingIncomingCount }}</div>
            <div class="stat-label">待处理</div>
          </div>
          <div class="stat-divider"></div>
          <div class="stat-item">
            <div class="stat-number">{{ outgoingPendingCount }}</div>
            <div class="stat-label">已发出</div>
          </div>
        </div>
      </div>
    </div>

    <!-- ========== Tab 导航栏 ========== -->
    <div class="tab-nav">
      <div class="tab-items">
        <div
            class="tab-item"
            :class="{active: activeTab === 'friends'}"
            @click="activeTab = 'friends'"
        >
          <el-icon><User /></el-icon>
          <span>好友列表</span>
        </div>
        <div
            class="tab-item"
            :class="{active: activeTab === 'requests'}"
            @click="activeTab = 'requests'"
        >
          <el-icon><Bell /></el-icon>
          <span>好友申请</span>
          <span v-if="pendingIncomingCount > 0" class="tab-badge">{{ pendingIncomingCount }}</span>
        </div>
      </div>
      <button class="btn-add-friend" @click="openAddDialog">
        <el-icon><Plus /></el-icon>
        <span>添加好友</span>
      </button>
    </div>

    <!-- ========== 好友列表 Tab ========== -->
    <div v-show="activeTab === 'friends'" class="tab-panel">
      <div class="panel-toolbar">
        <div class="search-box">
          <el-icon class="search-icon"><Search /></el-icon>
          <input
              v-model="friendSearchKey"
              placeholder="搜索好友昵称、账号或备注..."
              class="search-field"
          />
          <el-icon
              v-if="friendSearchKey"
              class="clear-icon"
              @click="friendSearchKey = ''"
          ><CircleClose /></el-icon>
        </div>
      </div>

      <!-- 好友卡片网格 -->
      <div v-loading="friendsLoading" class="friend-grid">
        <div v-if="filteredFriends.length === 0 && !friendsLoading" class="empty-state">
          <div class="empty-illustration">
            <el-icon><UserFilled /></el-icon>
          </div>
          <p v-if="friendSearchKey" class="empty-text">未找到匹配的好友</p>
          <p v-else class="empty-text">还没有好友，快去添加吧</p>
        </div>

        <div
            v-for="friend in filteredFriends"
            :key="friend.friendId"
            class="friend-card"
        >
          <!-- 卡片顶部彩色条 -->
          <div class="card-stripe"></div>

          <div class="card-body">
            <!-- 头像区 -->
            <div class="avatar-wrapper">
              <el-avatar :size="52" :src="friend.avatar" class="friend-avatar-circle">
                {{ (friend.username || '?').charAt(0).toUpperCase() }}
              </el-avatar>
              <div class="avatar-ring"></div>
            </div>

            <!-- 信息区 -->
            <div class="info-area">
              <div class="name-row">
                <span class="display-name">{{ friend.nickName || friend.username }}</span>
              </div>
              <div class="username-row">@{{ friend.username }}</div>
              <div v-if="friend.friendRemark" class="remark-tag">
                <el-icon><EditPen /></el-icon>
                {{ friend.friendRemark }}
              </div>
            </div>

            <!-- 操作按钮区 -->
            <div class="action-area">
              <button class="icon-btn chat-btn" @click="handleStartChat(friend)" title="发消息">
                <el-icon><ChatDotRound /></el-icon>
              </button>
              <button class="icon-btn remark-btn" @click="openRemarkDialog(friend)" title="备注">
                <el-icon><EditPen /></el-icon>
              </button>
              <button class="icon-btn delete-btn" @click="handleDeleteFriend(friend)" title="删除">
                <el-icon><Delete /></el-icon>
              </button>
            </div>
          </div>

          <!-- 卡片底部时间 -->
          <div class="card-footer">
            <el-icon><Clock /></el-icon>
            <span>{{ formatTime(friend.createTime) }} 成为好友</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ========== 好友申请 Tab ========== -->
    <div v-show="activeTab === 'requests'" class="tab-panel">
      <div class="panel-toolbar">
        <div class="direction-switch">
          <div
              class="direction-item"
              :class="{active: requestDirection === 'incoming'}"
              @click="requestDirection = 'incoming'"
          >
            <el-icon><Download /></el-icon>
            <span>收到的</span>
            <span v-if="pendingIncomingCount > 0" class="dir-count">{{ pendingIncomingCount }}</span>
          </div>
          <div
              class="direction-item"
              :class="{active: requestDirection === 'outgoing'}"
              @click="requestDirection = 'outgoing'"
          >
            <el-icon><Upload /></el-icon>
            <span>发出的</span>
          </div>
        </div>
      </div>

      <div v-loading="requestsLoading" class="request-list">
        <!-- 收到的申请 -->
        <template v-if="requestDirection === 'incoming'">
          <div v-if="incomingRequests.length === 0 && !requestsLoading" class="empty-state">
            <div class="empty-illustration blue">
              <el-icon><BellFilled /></el-icon>
            </div>
            <p class="empty-text">暂无收到的好友申请</p>
          </div>

          <div
              v-for="req in incomingRequests"
              :key="req.requestId"
              class="request-card"
              :class="{'is-pending': req.status === 0}"
          >
            <div class="request-avatar-box">
              <el-avatar :size="48" :src="req.otherAvatar" class="req-avatar">
                {{ (req.otherUsername || '?').charAt(0).toUpperCase() }}
              </el-avatar>
              <div class="req-direction-icon incoming">
                <el-icon><Download /></el-icon>
              </div>
            </div>

            <div class="request-info">
              <div class="req-name-row">
                <span class="display-name">{{ req.otherNickname || req.otherUsername }}</span>
                <span class="username-tag">@{{ req.otherUsername }}</span>
              </div>
              <div v-if="req.message" class="req-message">
                <el-icon><ChatLineSquare /></el-icon>
                {{ req.message }}
              </div>
              <div class="req-time">
                <el-icon><Clock /></el-icon>
                {{ formatTime(req.createTime) }}
              </div>
            </div>

            <div class="request-action">
              <template v-if="req.status === 0">
                <button class="pill-btn accept" @click="handleAcceptRequest(req)">
                  <el-icon><Check /></el-icon>
                  同意
                </button>
                <button class="pill-btn reject" @click="handleRejectRequest(req)">
                  <el-icon><Close /></el-icon>
                  拒绝
                </button>
              </template>
              <div v-else class="status-chip" :class="getStatusClass(req.status)">
                {{ getStatusText(req.status) }}
              </div>
            </div>
          </div>
        </template>

        <!-- 发出的申请 -->
        <template v-if="requestDirection === 'outgoing'">
          <div v-if="outgoingRequests.length === 0 && !requestsLoading" class="empty-state">
            <div class="empty-illustration green">
              <el-icon><Promotion /></el-icon>
            </div>
            <p class="empty-text">暂未发送过好友申请</p>
          </div>

          <div
              v-for="req in outgoingRequests"
              :key="req.requestId"
              class="request-card"
              :class="{'is-pending': req.status === 0}"
          >
            <div class="request-avatar-box">
              <el-avatar :size="48" :src="req.otherAvatar" class="req-avatar">
                {{ (req.otherUsername || '?').charAt(0).toUpperCase() }}
              </el-avatar>
              <div class="req-direction-icon outgoing">
                <el-icon><Upload /></el-icon>
              </div>
            </div>

            <div class="request-info">
              <div class="req-name-row">
                <span class="display-name">{{ req.otherNickname || req.otherUsername }}</span>
                <span class="username-tag">@{{ req.otherUsername }}</span>
              </div>
              <div v-if="req.message" class="req-message">
                <el-icon><ChatLineSquare /></el-icon>
                {{ req.message }}
              </div>
              <div class="req-time">
                <el-icon><Clock /></el-icon>
                {{ formatTime(req.createTime) }}
              </div>
            </div>

            <div class="request-action">
              <template v-if="req.status === 0">
                <div class="status-chip pending">等待验证</div>
                <button class="pill-btn cancel" @click="handleCancelRequest(req)">
                  <el-icon><Close /></el-icon>
                  取消
                </button>
              </template>
              <div v-else class="status-chip" :class="getStatusClass(req.status)">
                {{ getStatusText(req.status) }}
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- ========== 添加好友弹窗 ========== -->
    <el-dialog
        v-model="addDialogVisible"
        width="520px"
        :close-on-click-modal="false"
        class="add-dialog"
        :show-close="false"
    >
      <template #header>
        <div class="dialog-header-custom">
          <div class="dialog-header-gradient">
            <el-icon class="dialog-header-icon"><Search /></el-icon>
            <span class="dialog-header-text">添加好友</span>
          </div>
        </div>
      </template>

      <div class="add-dialog-body">
        <!-- 搜索区 -->
        <div class="add-search-box">
          <el-icon class="add-search-icon"><Search /></el-icon>
          <input
              v-model="searchKeyword"
              placeholder="输入用户名搜索..."
              class="add-search-input"
              @keyup.enter="handleSearchUsers"
          />
          <button class="add-search-btn" @click="handleSearchUsers" :disabled="searchLoading">
            {{ searchLoading ? '搜索中...' : '搜索' }}
          </button>
        </div>

        <!-- 搜索结果 -->
        <div class="add-results">
          <div v-if="!hasSearched" class="add-hint">
            <el-icon class="hint-icon"><Search /></el-icon>
            <span>输入用户名开始搜索新朋友</span>
          </div>

          <div v-else-if="searchResults.length === 0" class="add-hint">
            <el-icon class="hint-icon"><WarningFilled /></el-icon>
            <span>未找到相关用户</span>
          </div>

          <div
              v-for="user in searchResults"
              :key="user.id"
              class="add-result-item"
              :class="{'is-selected': selectedUserId === user.id}"
          >
            <div class="add-result-avatar">
              <el-avatar :size="42" :src="user.avatar">
                {{ (user.username || '?').charAt(0).toUpperCase() }}
              </el-avatar>
            </div>
            <div class="add-result-info">
              <span class="display-name">{{ user.nickName || user.username }}</span>
              <span class="username-tag">@{{ user.username }}</span>
            </div>

            <div class="add-result-action">
              <template v-if="selectedUserId === user.id">
                <input
                    v-model="requestMessage"
                    placeholder="验证消息..."
                    class="verify-input"
                    maxlength="50"
                />
                <button class="mini-btn cancel-mini" @click="selectedUserId = null">取消</button>
                <button class="mini-btn send-mini" @click="handleSendRequest(user)">发送</button>
              </template>
              <template v-else>
                <span v-if="user.id === currentUserId" class="self-tag">自己</span>
                <button v-else class="add-friend-btn" @click="selectedUserId = user.id">
                  <el-icon><Plus /></el-icon>
                  加好友
                </button>
              </template>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer-custom">
          <button class="footer-btn close" @click="addDialogVisible = false">关闭</button>
        </div>
      </template>
    </el-dialog>

    <!-- ========== 修改备注弹窗 ========== -->
    <el-dialog
        v-model="remarkDialogVisible"
        width="420px"
        :close-on-click-modal="false"
        class="remark-dialog"
        :show-close="false"
    >
      <template #header>
        <div class="dialog-header-custom">
          <div class="dialog-header-gradient teal">
            <el-icon class="dialog-header-icon"><EditPen /></el-icon>
            <span class="dialog-header-text">修改备注</span>
          </div>
        </div>
      </template>

      <div class="remark-dialog-body">
        <div class="remark-friend-preview">
          <el-avatar :size="40" :src="remarkForm.friendAvatar">
            {{ remarkForm.friendName.charAt(0).toUpperCase() }}
          </el-avatar>
          <div>
            <div class="display-name">{{ remarkForm.friendName }}</div>
            <div class="username-tag">{{ remarkForm.friendUsername }}</div>
          </div>
        </div>
        <div class="remark-field">
          <label class="remark-label">备注名</label>
          <input
              v-model="remarkForm.remark"
              placeholder="请输入备注名（留空清除备注）"
              maxlength="30"
              class="remark-input"
          />
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer-custom">
          <button class="footer-btn close" @click="remarkDialogVisible = false">取消</button>
          <button class="footer-btn confirm" :disabled="remarkLoading" @click="handleUpdateRemark">
            {{ remarkLoading ? '保存中...' : '确定' }}
          </button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, nextTick, onMounted, onUnmounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  User, Bell, Plus, Search, Delete, EditPen, ChatDotRound,
  Check, Close, UserFilled, BellFilled, Promotion,
  WarningFilled, CircleClose, Download, Upload, Clock,
  ChatLineSquare
} from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user.js'
import { useChatSessionStore } from '@/stores/chatSession.js'
import { friendAPI } from '@/api/friend.js'
import { chatAPI } from '@/api/chat.js'
import { userAPI } from '@/api/user.js'
import { subscribeNotify } from '@/utils/chatStomp.js'

const router = useRouter()
const userStore = useUserStore()
const chatStore = useChatSessionStore()

/**
 * 通知外层 Layout 重置布局坐标。
 * 好友管理页（Tab 切换 / 发消息 / 改备注 / 同意申请）都会触发较大规模 DOM 变化，
 * Chrome 滚动锚（scroll anchoring）有概率偷偷改掉 body/layout-container 的 scrollTop，
 * 导致外层紫 header 被向上裁出视窗 80px 左右。这里派发事件让 Layout 的多波 reset 兜底。
 */
const _emitLayoutReset = () => {
  try {
    if (typeof window !== 'undefined' && window.dispatchEvent && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(new CustomEvent('chat:layout-reset'))
    }
  } catch (_) { /* ignore */ }
}

// ===================== 状态定义 =====================

const activeTab = ref('friends')

/** 好友列表 */
const friends = ref([])
const friendsLoading = ref(false)
const friendSearchKey = ref('')

/** 好友申请 */
const requestDirection = ref('incoming')
const incomingRequests = ref([])
const outgoingRequests = ref([])
const requestsLoading = ref(false)

/** 添加好友弹窗 */
const addDialogVisible = ref(false)
const searchKeyword = ref('')
const searchResults = ref([])
const searchLoading = ref(false)
const hasSearched = ref(false)
const selectedUserId = ref(null)
const requestMessage = ref('')

/** 修改备注弹窗 */
const remarkDialogVisible = ref(false)
const remarkLoading = ref(false)
const remarkForm = reactive({
  friendId: null,
  friendName: '',
  friendUsername: '',
  friendAvatar: '',
  remark: ''
})

/** STOMP 通知取消订阅 */
let unsubscribeNotify = null

// ===================== 计算属性 =====================

const currentUserId = computed(() => userStore.userInfo?.id || null)

/** 过滤后的好友列表 */
const filteredFriends = computed(() => {
  if (!friendSearchKey.value) return friends.value
  const key = friendSearchKey.value.toLowerCase()
  return friends.value.filter(f =>
      (f.nickName || '').toLowerCase().includes(key) ||
      (f.username || '').toLowerCase().includes(key) ||
      (f.friendRemark || '').toLowerCase().includes(key)
  )
})

/** 待处理的收到申请数量 */
const pendingIncomingCount = computed(() => {
  return incomingRequests.value.filter(r => r.status === 0).length
})

/** 待处理的发出申请数量 */
const outgoingPendingCount = computed(() => {
  return outgoingRequests.value.filter(r => r.status === 0).length
})

// ===================== 数据加载 =====================

const loadFriends = async () => {
  friendsLoading.value = true
  try {
    friends.value = await friendAPI.listMyFriends() || []
  } catch (error) {
    console.error('加载好友列表失败', error)
  } finally {
    friendsLoading.value = false
  }
}

const loadIncomingRequests = async () => {
  try {
    incomingRequests.value = await friendAPI.listIncomingRequests() || []
  } catch (error) {
    console.error('加载收到申请失败', error)
  }
}

const loadOutgoingRequests = async () => {
  try {
    outgoingRequests.value = await friendAPI.listOutgoingRequests() || []
  } catch (error) {
    console.error('加载发出申请失败', error)
  }
}

const loadAllRequests = async () => {
  requestsLoading.value = true
  await Promise.all([loadIncomingRequests(), loadOutgoingRequests()])
  requestsLoading.value = false
}

// ===================== 好友操作 =====================

/**
 * 发消息：创建/复用私聊会话，跳转
 * friend.friendUserId 是对方用户ID
 */
const handleStartChat = async (friend) => {
  try {
    const session = await chatAPI.createPrivateSession(friend.friendUserId)
    // 先同步 currentSessionId → Sidebar 立即高亮（避免走 URL 时高亮不同步的残留）
    if (session && session.sessionId != null) await chatStore.selectSessionById(session.sessionId)
    // 刷新会话（确保新创建的会话也出现在侧栏）
    await chatStore.refreshSessions()
    router.push({ path: '/chat/session', query: { sessionId: session.sessionId } })
    // 跳转会话后 DOM 大幅变化（好友网格 → 聊天区），派发 reset 兜底
    nextTick(() => _emitLayoutReset())
  } catch (error) {
    console.error('创建会话失败', error)
  }
}

/** 打开修改备注弹窗 */
const openRemarkDialog = (friend) => {
  remarkForm.friendId = friend.friendId
  remarkForm.friendName = friend.nickName || friend.username
  remarkForm.friendUsername = friend.username
  remarkForm.friendAvatar = friend.avatar
  remarkForm.remark = friend.friendRemark || ''
  remarkDialogVisible.value = true
}

/** 提交修改备注 */
const handleUpdateRemark = async () => {
  remarkLoading.value = true
  try {
    await friendAPI.updateRemark({
      friendId: remarkForm.friendId,
      remark: remarkForm.remark
    })
    ElMessage.success('备注修改成功')
    remarkDialogVisible.value = false
    loadFriends()
    // 同步刷新 chatSessionStore 的备注缓存 → 会话昵称立即更新
    try { await chatStore.refreshFriendRemarks() } catch (_) {}
    // 备注修改：会话列表昵称也会刷新，派发 reset 兜底
    nextTick(() => _emitLayoutReset())
  } catch (error) {
    console.error('修改备注失败', error)
  } finally {
    remarkLoading.value = false
  }
}

/** 删除好友 */
const handleDeleteFriend = (friend) => {
  ElMessageBox.confirm(
      `确定要删除好友「${friend.nickName || friend.username}」吗？删除后将不再接收对方消息。`,
      '删除好友',
      {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    try {
      await friendAPI.removeFriend(friend.friendId)
      ElMessage.success('已删除好友')
      loadFriends()
    } catch (error) {
      console.error('删除好友失败', error)
    }
  }).catch(() => {})
}

// ===================== 好友申请操作 =====================

const handleAcceptRequest = (req) => {
  ElMessageBox.confirm(
      `确定同意「${req.otherNickname || req.otherUsername}」的好友申请吗？`,
      '同意申请',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'success'
      }
  ).then(async () => {
    try {
      await friendAPI.acceptRequest(req.requestId)
      ElMessage.success('已添加为好友')
      loadFriends()
      loadAllRequests()
      nextTick(() => _emitLayoutReset())
    } catch (error) {
      console.error('同意申请失败', error)
    }
  }).catch(() => {})
}

const handleRejectRequest = (req) => {
  ElMessageBox.confirm(
      `确定拒绝「${req.otherNickname || req.otherUsername}」的好友申请吗？`,
      '拒绝申请',
      {
        confirmButtonText: '确定拒绝',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    try {
      await friendAPI.rejectRequest(req.requestId)
      ElMessage.success('已拒绝申请')
      loadAllRequests()
    } catch (error) {
      console.error('拒绝申请失败', error)
    }
  }).catch(() => {})
}

const handleCancelRequest = (req) => {
  ElMessageBox.confirm(
      `确定取消向「${req.otherNickname || req.otherUsername}」发送的好友申请吗？`,
      '取消申请',
      {
        confirmButtonText: '确定取消',
        cancelButtonText: '保留',
        type: 'warning'
      }
  ).then(async () => {
    try {
      await friendAPI.cancelRequest(req.requestId)
      ElMessage.success('已取消申请')
      loadAllRequests()
    } catch (error) {
      console.error('取消申请失败', error)
    }
  }).catch(() => {})
}

// ===================== 添加好友 =====================

const openAddDialog = () => {
  addDialogVisible.value = true
  searchKeyword.value = ''
  searchResults.value = []
  hasSearched.value = false
  selectedUserId.value = null
  requestMessage.value = ''
}

const handleSearchUsers = async () => {
  if (!searchKeyword.value.trim()) {
    ElMessage.warning('请输入用户名')
    return
  }
  searchLoading.value = true
  hasSearched.value = true
  selectedUserId.value = null
  try {
    const result = await userAPI.searchUsers(searchKeyword.value.trim())
    searchResults.value = result.records || []
  } catch (error) {
    console.error('搜索用户失败', error)
    searchResults.value = []
  } finally {
    searchLoading.value = false
  }
}

const handleSendRequest = async (user) => {
  try {
    await friendAPI.sendRequest({
      toUserId: user.id,
      message: requestMessage.value || `我是${userStore.userInfo?.nickName || userStore.userInfo?.username}`
    })
    ElMessage.success('好友申请已发送')
    selectedUserId.value = null
    requestMessage.value = ''
    loadOutgoingRequests()
  } catch (error) {
    console.error('发送申请失败', error)
  }
}

// ===================== STOMP 通知 =====================

const onNotify = (data) => {
  switch (data.type) {
    case 'friend_request':
      loadIncomingRequests()
      break
    case 'friend_accept':
      loadFriends()
      loadOutgoingRequests()
      break
    case 'friend_reject':
      loadOutgoingRequests()
      break
    case 'friend_removed':
      loadFriends()
      break
  }
}

// ===================== 工具函数 =====================

const formatTime = (timeStr) => {
  if (!timeStr) return ''
  return timeStr.replace('T', ' ').substring(0, 16)
}

const getStatusText = (status) => {
  const map = { 0: '待处理', 1: '已同意', 2: '已拒绝', 3: '已取消' }
  return map[status] || '未知'
}

const getStatusClass = (status) => {
  const map = { 0: 'pending', 1: 'accepted', 2: 'rejected', 3: 'canceled' }
  return map[status] || 'pending'
}

// ===================== 生命周期 =====================

onMounted(() => {
  loadFriends()
  loadAllRequests()
  unsubscribeNotify = subscribeNotify(onNotify)
  // 首次进入好友管理页：DOM 从零→紫条+Tab+网格，派发 reset 兜底
  nextTick(() => _emitLayoutReset())
})

onUnmounted(() => {
  if (unsubscribeNotify) {
    unsubscribeNotify()
    unsubscribeNotify = null
  }
})

// ===================== Watch：Tab 切换派发 layout-reset =====================
watch(
    () => activeTab.value,
    () => {
      // 好友列表 <-> 好友申请：两套网格 DOM 切换（v-show），flex 高度短暂重算可能触发滚动锚
      nextTick(() => _emitLayoutReset())
    }
)
watch(
    () => requestDirection.value,
    () => {
      nextTick(() => _emitLayoutReset())
    }
)
</script>

<style scoped>
.friend-page {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  overflow: hidden;      /* 内层 tab-panel 独立滚动，不拉长外层 Layout */
}

/* ============================================================
 * 顶部统计区（配合右侧悬浮菜单：不再紫渐变 Hero
 *   改为一行紧凑数据条：白底 + 顶部 2px 紫线 + 左侧标题/副标题 + 右侧3项小统计
 *   高度约 50px，让面板内容区占 90%+ 垂直空间）
 * ============================================================ */
.hero-section {
  position: relative;
  background: #fff;
  padding: 10px 24px;
  border-top: 2px solid #8b7ee8;
  border-bottom: 1px solid #ebeef5;
  overflow: hidden;
  flex-shrink: 0;
}

.hero-bg-decoration { display: none; }   /* 隐藏浮动装饰球 */

.hero-content {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.hero-left {
  color: #1A1A2E;
  display: flex;
  align-items: center;
  gap: 14px;
}

.hero-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.2px;
}

.hero-icon {
  font-size: 20px;
  color: #667eea;
}

.hero-subtitle {
  margin: 0;
  font-size: 12px;
  color: #9B9388;
  padding-left: 14px;
  border-left: 1px solid #ebeef5;
}

.hero-stats {
  display: flex;
  align-items: center;
  gap: 14px;
  background: #fff;
  border: 1px solid #ebeef5;
  padding: 6px 14px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(143,130,106,0.04);
}

.stat-item {
  text-align: center;
  min-width: 44px;
}

.stat-number {
  font-size: 18px;
  font-weight: 700;
  color: #667eea;
  line-height: 1.1;
}

.stat-number.highlight {
  color: #E07A5F;
}

.stat-label {
  font-size: 11px;
  color: #909399;
  margin-top: 3px;
}

.stat-divider {
  width: 1px;
  height: 28px;
  background: #ebeef5;
}

/* ============================================================
 * Tab 导航栏（压缩高度 + 浅灰底淡阴影）
 * ============================================================ */
.tab-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 24px;
  background: #fafafa;
  border-bottom: 1px solid #ebeef5;
  flex-shrink: 0;
}

.tab-items {
  display: flex;
  gap: 4px;
}

.tab-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  color: #909399;
  border-bottom: 3px solid transparent;
  margin-bottom: -1px;   /* 与父 border-bottom 咬合 */
  transition: all 0.25s ease;
  position: relative;
}

.tab-item:hover { color: #667eea; }
.tab-item.active { color: #667eea; border-bottom-color: #667eea; font-weight: 600; }

.tab-badge {
  background: linear-gradient(135deg, #f5576c 0%, #ff6b6b 100%);
  color: white;
  font-size: 11px;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 10px;
  min-width: 18px;
  text-align: center;
}

.btn-add-friend {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.35);
}

.btn-add-friend:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 18px rgba(102, 126, 234, 0.5);
}

.btn-add-friend:active {
  transform: translateY(0);
}

/* ============================================================
 * Tab 面板
 * ============================================================ */
.tab-panel {
  flex: 1 1 auto;
  min-height: 0;
  padding: 14px 24px 16px;
  overflow-y: auto;
}

.panel-toolbar {
  margin-bottom: 12px;
}

/* ============================================================
 * 搜索框
 * ============================================================ */
.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: white;
  border-radius: 12px;
  padding: 0 16px;
  width: 360px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  border: 2px solid transparent;
  transition: border-color 0.3s;
}

.search-box:focus-within {
  border-color: #667eea;
}

.search-icon {
  font-size: 18px;
  color: #c0c4cc;
}

.search-field {
  flex: 1;
  border: none;
  outline: none;
  padding: 11px 0;
  font-size: 14px;
  background: transparent;
  color: #303133;
}

.search-field::placeholder {
  color: #c0c4cc;
}

.clear-icon {
  font-size: 16px;
  color: #c0c4cc;
  cursor: pointer;
  transition: color 0.3s;
}

.clear-icon:hover {
  color: #909399;
}

/* ============================================================
 * 方向切换（收到/发出）
 * ============================================================ */
.direction-switch {
  display: inline-flex;
  gap: 4px;
  background: white;
  padding: 4px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.direction-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  color: #909399;
  transition: all 0.3s ease;
  position: relative;
}

.direction-item:hover {
  color: #667eea;
  background: rgba(102, 126, 234, 0.05);
}

.direction-item.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}

.dir-count {
  background: rgba(245, 87, 108, 0.9);
  color: white;
  font-size: 11px;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 10px;
  min-width: 18px;
  text-align: center;
}

.direction-item.active .dir-count {
  background: rgba(255, 255, 255, 0.3);
}

/* ============================================================
 * 好友卡片网格
 * ============================================================ */
.friend-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 16px;
}

.friend-card {
  background: white;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
  border: 1px solid transparent;
}

.friend-card:hover {
  box-shadow: 0 8px 28px rgba(102, 126, 234, 0.15);
  border-color: rgba(102, 126, 234, 0.15);
  transform: translateY(-4px);
}

/* 卡片顶部彩色条 */
.card-stripe {
  height: 4px;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
}

.card-body {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 20px 12px;
}

/* 头像 */
.avatar-wrapper {
  position: relative;
  flex-shrink: 0;
}

.friend-avatar-circle {
  border: 3px solid #f0f2f5;
  transition: border-color 0.3s;
}

.friend-card:hover .friend-avatar-circle {
  border-color: rgba(102, 126, 234, 0.2);
}

.avatar-ring {
  position: absolute;
  top: -2px;
  left: -2px;
  right: -2px;
  bottom: -2px;
  border-radius: 50%;
  border: 2px solid transparent;
  transition: border-color 0.3s;
}

.friend-card:hover .avatar-ring {
  border-color: rgba(102, 126, 234, 0.3);
}

/* 信息区 */
.info-area {
  flex: 1;
  min-width: 0;
}

.name-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 2px;
}

.display-name {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.username-row {
  font-size: 12px;
  color: #909399;
  margin-bottom: 6px;
}

.username-tag {
  font-size: 12px;
  color: #909399;
  background: #f4f4f5;
  padding: 1px 8px;
  border-radius: 8px;
}

.remark-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #667eea;
  background: rgba(102, 126, 234, 0.08);
  padding: 2px 10px;
  border-radius: 8px;
}

.remark-tag .el-icon {
  font-size: 11px;
}

/* 操作按钮 */
.action-area {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-size: 15px;
  transition: all 0.3s ease;
}

.chat-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.chat-btn:hover {
  transform: scale(1.1);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.remark-btn {
  background: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.remark-btn:hover {
  background: #667eea;
  color: white;
  transform: scale(1.1);
}

.delete-btn {
  background: rgba(245, 87, 108, 0.1);
  color: #f5576c;
}

.delete-btn:hover {
  background: #f5576c;
  color: white;
  transform: scale(1.1);
}

/* 卡片底部 */
.card-footer {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 20px 14px;
  font-size: 12px;
  color: #c0c4cc;
}

.card-footer .el-icon {
  font-size: 12px;
}

/* ============================================================
 * 申请卡片列表
 * ============================================================ */
.request-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 720px;
}

.request-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px 20px;
  background: white;
  border-radius: 14px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  transition: all 0.3s ease;
  border-left: 4px solid transparent;
}

.request-card.is-pending {
  border-left-color: #faad14;
}

.request-card:hover {
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.06);
}

.request-avatar-box {
  position: relative;
  flex-shrink: 0;
}

.req-avatar {
  border: 2px solid #f0f2f5;
}

.req-direction-icon {
  position: absolute;
  bottom: -2px;
  right: -2px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: white;
  border: 2px solid white;
}

.req-direction-icon.incoming {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.req-direction-icon.outgoing {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
}

.request-info {
  flex: 1;
  min-width: 0;
}

.req-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.req-message {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #606266;
  margin-bottom: 4px;
}

.req-message .el-icon {
  font-size: 12px;
  color: #c0c4cc;
}

.req-time {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #c0c4cc;
}

.req-time .el-icon {
  font-size: 12px;
}

.request-action {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

/* 药丸按钮 */
.pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 7px 16px;
  border: none;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  white-space: nowrap;
}

.pill-btn.accept {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  color: white;
  box-shadow: 0 2px 8px rgba(17, 153, 142, 0.3);
}

.pill-btn.accept:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 14px rgba(17, 153, 142, 0.45);
}

.pill-btn.reject {
  background: rgba(245, 87, 108, 0.1);
  color: #f5576c;
}

.pill-btn.reject:hover {
  background: #f5576c;
  color: white;
}

.pill-btn.cancel {
  background: rgba(245, 87, 108, 0.1);
  color: #f5576c;
}

.pill-btn.cancel:hover {
  background: #f5576c;
  color: white;
}

/* 状态标签 */
.status-chip {
  font-size: 12px;
  font-weight: 500;
  padding: 4px 14px;
  border-radius: 20px;
}

.status-chip.pending {
  background: rgba(250, 173, 20, 0.12);
  color: #faad14;
}

.status-chip.accepted {
  background: rgba(17, 153, 142, 0.1);
  color: #11998e;
}

.status-chip.rejected {
  background: rgba(245, 87, 108, 0.1);
  color: #f5576c;
}

.status-chip.canceled {
  background: rgba(144, 147, 153, 0.1);
  color: #909399;
}

/* ============================================================
 * 空状态
 * ============================================================ */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
}

.empty-illustration {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  color: #667eea;
  margin-bottom: 16px;
}

.empty-illustration.blue {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(240, 147, 251, 0.1) 100%);
  color: #667eea;
}

.empty-illustration.green {
  background: linear-gradient(135deg, rgba(17, 153, 142, 0.1) 0%, rgba(56, 239, 125, 0.1) 100%);
  color: #11998e;
}

.empty-text {
  font-size: 14px;
  color: #c0c4cc;
}

/* ============================================================
 * 添加好友弹窗
 * ============================================================ */
.add-dialog :deep(.el-dialog),
.remark-dialog :deep(.el-dialog) {
  border-radius: 18px;
  overflow: hidden;
}

.dialog-header-custom {
  margin: -20px -20px 0;
}

.dialog-header-gradient {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.dialog-header-gradient.teal {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
}

.dialog-header-icon {
  font-size: 22px;
}

.dialog-header-text {
  font-size: 17px;
  font-weight: 600;
}

.add-dialog-body {
  padding: 24px;
}

/* 搜索框 */
.add-search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #f5f7fa;
  border-radius: 12px;
  padding: 0 16px;
  margin-bottom: 20px;
  border: 2px solid transparent;
  transition: border-color 0.3s;
}

.add-search-box:focus-within {
  border-color: #667eea;
  background: white;
}

.add-search-icon {
  font-size: 18px;
  color: #c0c4cc;
}

.add-search-input {
  flex: 1;
  border: none;
  outline: none;
  padding: 12px 0;
  font-size: 14px;
  background: transparent;
  color: #303133;
}

.add-search-input::placeholder {
  color: #c0c4cc;
}

.add-search-btn {
  padding: 8px 20px;
  border: none;
  border-radius: 8px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.add-search-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.35);
}

.add-search-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 搜索结果 */
.add-results {
  max-height: 340px;
  overflow-y: auto;
}

.add-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 50px 20px;
  color: #c0c4cc;
}

.hint-icon {
  font-size: 36px;
}

/* 搜索结果项 */
.add-result-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 12px;
  transition: all 0.3s ease;
  border: 1px solid transparent;
}

.add-result-item:hover {
  background: #f5f7fa;
}

.add-result-item.is-selected {
  background: rgba(102, 126, 234, 0.05);
  border-color: rgba(102, 126, 234, 0.2);
}

.add-result-avatar {
  flex-shrink: 0;
}

.add-result-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.add-result-action {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.verify-input {
  width: 140px;
  padding: 6px 10px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  font-size: 13px;
  outline: none;
  transition: border-color 0.3s;
}

.verify-input:focus {
  border-color: #667eea;
}

.mini-btn {
  padding: 6px 12px;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.cancel-mini {
  background: #f4f4f5;
  color: #909399;
}

.cancel-mini:hover {
  background: #e9e9eb;
}

.send-mini {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.send-mini:hover {
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.35);
}

.self-tag {
  font-size: 12px;
  color: #c0c4cc;
  background: #f4f4f5;
  padding: 4px 12px;
  border-radius: 6px;
}

.add-friend-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 14px;
  border: none;
  border-radius: 8px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.add-friend-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.35);
}

/* ============================================================
 * 修改备注弹窗
 * ============================================================ */
.remark-dialog-body {
  padding: 24px;
}

.remark-friend-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 12px;
  margin-bottom: 20px;
}

.remark-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.remark-label {
  font-size: 14px;
  font-weight: 500;
  color: #606266;
}

.remark-input {
  padding: 10px 14px;
  border: 2px solid #ebeef5;
  border-radius: 10px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.3s;
  background: #f5f7fa;
}

.remark-input:focus {
  border-color: #11998e;
  background: white;
}

/* ============================================================
 * 弹窗底部
 * ============================================================ */
.dialog-footer-custom {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 24px;
  border-top: 1px solid #f0f0f0;
}

.footer-btn {
  padding: 9px 22px;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.footer-btn.close {
  background: #f4f4f5;
  color: #606266;
}

.footer-btn.close:hover {
  background: #e9e9eb;
}

.footer-btn.confirm {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.footer-btn.confirm:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.45);
}

.footer-btn.confirm:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

/* ============================================================
 * 响应式
 * ============================================================ */
@media (max-width: 768px) {
  .hero-content {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }

  .friend-grid {
    grid-template-columns: 1fr;
  }

  .search-box {
    width: 100%;
  }
}
</style>