<template>
  <aside class="session-sidebar" :class="{collapsed: store.sidebarCollapsed}">

    <div class="sidebar-header">
      <!-- 顶部品牌色线：视觉锚点（右侧栏 → 仍保留一条顶部紫色分隔） -->
      <div class="sidebar-decoration"></div>

      <div class="sidebar-title-row">
        <el-icon class="header-icon"><ChatDotRound /></el-icon>
        <span class="header-title">消息</span>
        <button class="collapse-btn" @click="store.sidebarCollapsed = !store.sidebarCollapsed"
                :title="store.sidebarCollapsed ? '展开' : '收起'">
          <!-- 右侧栏：展开按钮（向左）/ 收起按钮（向右）图标语义一致即可，仍用 Fold/Expand -->
          <el-icon><Fold v-if="!store.sidebarCollapsed" /><Expand v-else /></el-icon>
        </button>
      </div>

      <!-- 搜索框（仅展开） -->
      <div v-show="!store.sidebarCollapsed" class="session-search">
        <el-icon class="search-icon"><Search /></el-icon>
        <input
            v-model="store.sessionSearchKey"
            placeholder="搜索会话..."
            class="session-search-input"
        />
      </div>
    </div>

    <!-- ============================================================
         中部：会话列表（展开 / 收缩两套 DOM，都独立滚动）
         ============================================================ -->
    <!-- 展开状态 -->
    <div v-show="!store.sidebarCollapsed" v-loading="store.sessionsLoading" class="session-list">
      <div v-if="store.filteredSessions.length === 0 && !store.sessionsLoading" class="sessions-empty">
        <div class="empty-illustration">
          <el-icon><ChatDotRound /></el-icon>
        </div>
        <p class="empty-text">暂无会话</p>
        <p class="empty-tip" v-if="canSeeFriends">去页脚「我的好友」，选择好友开始聊天</p>
        <p class="empty-tip" v-else>暂无可用会话</p>
      </div>

      <div
          v-for="session in store.filteredSessions"
          :key="session.sessionId"
          class="session-card"
          :class="{
            active: isSessionActive(session),
            hasUnread: session.unreadCount > 0
          }"
          @click="onPickSession(session)">
        <div class="session-avatar-box">
          <el-avatar :size="44" :src="store.getOtherAvatar(session)" class="session-avatar">
            {{ store.getInitial(store.getOtherNickname(session)) }}
          </el-avatar>
          <span v-if="session.unreadCount > 0" class="unread-badge">
            {{ session.unreadCount > 99 ? '99+' : session.unreadCount }}
          </span>
        </div>
        <div class="session-info">
          <div class="session-top">
            <span class="session-name">{{ store.getOtherNickname(session) }}</span>
            <span class="session-time">{{ formatSessionTime(session.lastMessageTime) }}</span>
          </div>
          <div class="session-preview">
            {{ session.lastMessageContent || '暂无消息' }}
          </div>
        </div>
      </div>
    </div>

    <!-- 收起状态：只显示头像（侧栏在右边，tooltip 朝左显示） -->
    <div v-if="store.sidebarCollapsed" class="session-list-collapsed">
      <el-tooltip
          v-for="session in store.sessions"
          :key="session.sessionId"
          :content="store.getOtherNickname(session)"
          placement="left">
        <div
            class="mini-avatar-item"
            :class="{active: isSessionActive(session)}"
            @click="onPickSession(session)">
          <el-avatar :size="38" :src="store.getOtherAvatar(session)">
            {{ store.getInitial(store.getOtherNickname(session)) }}
          </el-avatar>
          <span v-if="session.unreadCount > 0" class="mini-dot"></span>
        </div>
      </el-tooltip>
    </div>

    <!-- ============================================================
         页脚：我的好友入口（无论展开/收缩都常驻）
         ============================================================ -->
    <div v-if="canSeeFriends" class="sidebar-footer">
      <!-- 展开：完整卡片（和旧版 header 里一致，但挪到页脚更自然） -->
      <div v-if="!store.sidebarCollapsed" class="my-friends-entry" @click="goFriends">
        <div class="mfe-icon">
          <el-icon><UserFilled /></el-icon>
        </div>
        <div class="mfe-texts">
          <span class="mfe-title">我的好友</span>
          <span class="mfe-sub">管理好友 / 发起私聊</span>
        </div>
        <el-icon class="mfe-arrow"><ArrowLeft /></el-icon>
      </div>

      <!-- 收缩：单独一个图标按钮，不消失；tooltip 朝左 -->
      <el-tooltip v-else content="我的好友" placement="left">
        <button class="mini-friends-btn" type="button" @click="goFriends" title="我的好友">
          <el-icon><UserFilled /></el-icon>
        </button>
      </el-tooltip>
    </div>
  </aside>
</template>

<script setup>
import { computed, nextTick, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElTooltip } from 'element-plus'
import {
  ChatDotRound, Fold, Expand, Search, UserFilled, ArrowLeft
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user.js'
import { useChatSessionStore } from '@/stores/chatSession.js'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const store = useChatSessionStore()

/**
 * 通知外层 Layout 重置布局坐标。
 * Sidebar 点击会话卡片 / 切换到好友页时，主区域 DOM 会大幅变化，
 * Chrome 滚动锚（scroll anchoring）有概率偷偷改掉 body/layout-container 的 scrollTop，
 * 导致紫 header 被向上裁出视窗 80px 左右。这里派发事件让 Layout 的"多波 reset 器"兜底。
 */
const _emitLayoutReset = () => {
  try {
    if (typeof window !== 'undefined' && window.dispatchEvent && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(new CustomEvent('chat:layout-reset'))
    }
  } catch (_) { /* ignore */ }
}

/** 权限：chat:friend:list 才能看到「我的好友」入口 */
const canSeeFriends = computed(() => userStore.hasPermission('chat:friend:list'))

const goFriends = () => {
  router.push('/chat/friends').then(() => {
    // 跳好友页后 DOM 完全重建，派发一次 reset 兜底
    nextTick(() => _emitLayoutReset())
  })
}

/**
 * 点击会话：
 *  1) 任何情况下，先统一把 currentSessionId 写入 store（使高亮立即切换 → 解决"旧高亮残留"问题）
 *  2) 如果当前不在私聊页 → 再跳到 /chat/session，带上 sessionId 让详情页直接加载
 *  3) 已经在私聊页 → selectSession 已完成了路由内的 currentSessionId 切换
 */
const onPickSession = async (session) => {
  if (!session) return
  await store.selectSession(session)
  if (!route.path.startsWith('/chat/session')) {
    await router.push({ path: '/chat/session', query: { sessionId: session.sessionId } })
  }
  // ★ 无论是 router.push 还是 store 改 currentSessionId（ChatSession.vue 的 watch 会 catch），
  //   这里都主动派发一次 reset（ChatSession 端 switchSession 完成后也会再派一次，双重保险）。
  nextTick(() => _emitLayoutReset())
}

/**
 * 高亮：**单一判定来源**（store.currentSessionId），避免 URL.sessionId 与 store
 *  不同步导致"两个都被点亮"的残留问题。
 *  （onPickSession 已保证切换时统一写 currentSessionId；好友页点"发起私聊"走
 *   store.selectSessionById 也会写 currentSessionId）
 */
const isSessionActive = (session) => {
  if (!session || !store.currentSessionId) return false
  return store.currentSessionId === session.sessionId
}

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

onMounted(async () => {
  try {
    // 侧栏挂载时加载会话 + 备注（只会真的加载一次）
    await store.loadSessions()
    await store.loadFriendRemarks()
    // 确保 STOMP 通知订阅（收到新消息自动刷新会话列表/未读）
    store.ensureNotifySubscribed()
  } catch (e) {
    console.error('[SidebarChat] onMounted 失败，会话侧栏可能为空，但不影响主内容', e)
  }
})
</script>

<style scoped>
/* 右侧消息菜单栏：白底 + 左分隔线（border-left） + 顶部 2px 紫线 */
.session-sidebar {
  width: 300px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  /* 右侧栏：与左邻 .chat-body 的分隔线在左边缘 */
  border-left: 1px solid #ebeef5;
  border-right: none;
  overflow: hidden;
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  height: 100%;
}

.session-sidebar.collapsed { width: 64px; }

.sidebar-header {
  position: relative;
  padding: 10px 14px 12px;
  background: #fff;
  border-bottom: 1px solid #ebeef5;
  border-top: 2px solid #8b7ee8;
  overflow: hidden;
  flex-shrink: 0;
  color: #1A1A2E;
}
.sidebar-decoration { display: none; }

.sidebar-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #1A1A2E;
  margin-bottom: 10px;
}
.header-icon { font-size: 18px; color: #667eea; }
.header-title { font-size: 15px; font-weight: 700; flex: 1; color: #1A1A2E; letter-spacing: 0.2px; }

.session-sidebar.collapsed .sidebar-title-row { justify-content: center; margin-bottom: 0; }
.session-sidebar.collapsed .header-title { display: none; }

/* 折叠按钮 */
.collapse-btn {
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: #f7f6f3;
  color: #7C7569;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 14px;
}
.collapse-btn:hover {
  background: #667eea;
  color: white;
  transform: rotate(15deg) scale(1.08);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

/* 搜索 */
.session-search {
  position: relative;
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 8px;
  padding: 0 10px;
  border: 1px solid #e4e7ed;
  transition: border-color .2s ease, box-shadow .2s ease;
  margin-bottom: 0;
}
.session-search:focus-within {
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102,126,234,0.12);
}
.search-icon { font-size: 14px; color: #a8abb2; }
.session-search-input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  padding: 8px;
  font-size: 13px;
  color: #303133;
}
.session-search-input::placeholder { color: #c0c4cc; }

/* 会话列表（中部：占满剩余空间并独立滚动） */
.session-list {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 10px 12px;
}
.session-list::-webkit-scrollbar { width: 6px; }
.session-list::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 3px; }

/* 空状态 */
.sessions-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 16px;
  color: #9B9388;
  text-align: center;
}
.empty-illustration {
  width: 72px; height: 72px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(102,126,234,0.15), rgba(118,75,162,0.15));
  display: flex; align-items: center; justify-content: center;
  margin-bottom: 16px;
  color: #667eea;
  font-size: 32px;
}
.empty-text { margin: 0 0 6px; font-size: 14px; font-weight: 600; color: #1A1A2E; }
.empty-tip { margin: 0; font-size: 12px; color: #9B9388; }

/* 会话卡片 */
.session-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border-radius: 12px;
  cursor: pointer;
  margin-bottom: 6px;
  transition: all 0.2s ease;
  border: 1px solid transparent;
  position: relative;
  background: transparent;
}
.session-card:hover {
  background: #f5f7fa;
  transform: translateX(-2px); /* 侧栏在右侧：hover 朝左移动更自然 */
  border-color: #ebeef5;
}
.session-card.active {
  background: linear-gradient(135deg, rgba(102,126,234,0.1), rgba(118,75,162,0.1));
  border-color: rgba(102,126,234,0.18);
}
.session-card.active::before {
  /* 高亮指示条：侧栏在右 → 放在右边外侧与内容壳之间（右缘贴边） */
  content: '';
  position: absolute;
  right: 0; top: 12px; bottom: 12px;
  width: 3px;
  border-radius: 3px 0 0 3px;
  background: linear-gradient(180deg, #667eea, #764ba2);
}
.session-card.hasUnread { background: rgba(102, 126, 234, 0.04); }

.session-avatar-box { position: relative; flex-shrink: 0; }
.session-avatar { border: 2px solid #ffffff; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
.unread-badge {
  position: absolute;
  top: -4px; right: -4px;
  min-width: 18px; height: 18px;
  padding: 0 5px;
  background: #ef4444;
  color: #fff;
  border-radius: 9px;
  font-size: 10px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 2px solid #fff;
  box-shadow: 0 2px 4px rgba(239,68,68,0.35);
  z-index: 1;
}

.session-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.session-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.session-name {
  font-weight: 600;
  font-size: 14px;
  color: #1A1A2E;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.session-time { font-size: 11px; color: #a8abb2; flex-shrink: 0; }
.session-preview {
  margin-top: 4px;
  font-size: 12px;
  color: #8a8a8a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ———————————————— 收缩：头像列表 + 底部"我的好友"图标 ———————————————— */
.session-list-collapsed {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 12px 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.mini-avatar-item { position: relative; cursor: pointer; transition: transform 0.2s ease; padding: 2px; }
.mini-avatar-item:hover { transform: scale(1.08) translateY(-1px); }
.mini-avatar-item.active :deep(.el-avatar) { box-shadow: 0 0 0 2px #667eea, 0 2px 10px rgba(102,126,234,0.35); }
.mini-dot {
  position: absolute;
  top: 0; right: 0;
  width: 10px; height: 10px;
  background: #ef4444;
  border-radius: 50%;
  border: 2px solid #fff;
}

/* ———————————————— 页脚：我的好友入口 ———————————————— */
.sidebar-footer {
  flex-shrink: 0;
  padding: 10px 12px 14px;
  border-top: 1px solid #ebeef5;
  background: #fff;
}

/* 展开：好友入口卡片（和旧版 header 中一致，但箭头改为向左，呼应"去左侧主内容区"） */
.my-friends-entry {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(102,126,234,0.08), rgba(118,75,162,0.08));
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid rgba(102,126,234,0.12);
}
.my-friends-entry:hover {
  background: linear-gradient(135deg, rgba(102,126,234,0.18), rgba(118,75,162,0.18));
  transform: translateX(-2px);
  box-shadow: 0 6px 14px rgba(102,126,234,0.16);
}
.mfe-icon {
  width: 30px; height: 30px; flex-shrink: 0;
  border-radius: 9px;
  display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  font-size: 14px;
}
.mfe-texts { flex: 1; display: flex; flex-direction: column; line-height: 1.2; min-width: 0; }
.mfe-title { font-size: 13px; font-weight: 600; color: #1A1A2E; }
.mfe-sub { font-size: 11px; color: #71717a; margin-top: 2px; }
.mfe-arrow { font-size: 14px; color: #667eea; }

/* 收缩：我的好友独立图标按钮（不随 v-show 去掉，一直显示） */
.mini-friends-btn {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  border: 1px solid rgba(102,126,234,0.2);
  background: linear-gradient(135deg, rgba(102,126,234,0.1), rgba(118,75,162,0.1));
  color: #667eea;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  margin: 0 auto;
  padding: 0;
}
.mini-friends-btn:hover {
  transform: translateX(-2px) scale(1.04);
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  box-shadow: 0 6px 14px rgba(102,126,234,0.25);
}
.mini-friends-btn .el-icon { font-size: 16px; }
</style>
