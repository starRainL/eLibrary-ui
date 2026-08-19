<template>
  <!-- 外层容器：全屏，纵向 flex（顶部栏 + 下方区域） -->
  <div class="layout-container">
    <!-- 背景装饰：网格 + 水印 -->
    <div class="bg-decoration">
      <div class="bg-grid"></div>
      <div class="bg-watermark">eLibrary</div>
    </div>

    <!-- ========== 顶部栏 ========== -->
    <div class="layout-header">
      <!-- 渐变背景装饰球 -->
      <div class="header-decoration">
        <div class="deco-circle c1"></div>
        <div class="deco-circle c2"></div>
        <div class="deco-circle c3"></div>
        <div class="deco-circle c4"></div>
        <div class="deco-circle c5"></div>
      </div>

      <!-- 顶部栏底部渐变衔接条 -->
      <div class="header-bottom-connector"></div>

      <!-- 左侧：Logo + 系统名称 -->
      <div class="header-left">
        <div class="logo">
          <div class="logo-icon-wrap">
            <el-icon class="logo-icon"><Reading /></el-icon>
          </div>
          <div class="logo-text-group">
            <span class="logo-text">eLibrary</span>
            <span class="logo-subtitle">智慧图书管理系统</span>
          </div>
        </div>
      </div>

      <!-- 中间：提示标签 -->
      <div class="header-center-tip" v-if="!isPinned">
        <el-icon class="tip-icon"><MagicStick /></el-icon>
        <span class="tip-text">移动鼠标到左侧边缘可呼出菜单</span>
      </div>

      <!-- 右侧：快捷按钮 + 面包屑 + 角色 + 用户信息 -->
      <div class="header-right">

        <!-- 刷新按钮 -->
        <el-tooltip content="刷新当前页面" placement="bottom" :show-after="300">
          <div class="header-quick-btn" @click="refreshPage">
            <el-icon :class="{'spin-anim': isRefreshing}"><RefreshRight /></el-icon>
          </div>
        </el-tooltip>

        <!-- 面包屑卡片 -->
        <div class="breadcrumb-card">
          <div class="breadcrumb-dot"></div>
          <span class="breadcrumb-label">{{ $route.meta?.title || '首页' }}</span>
        </div>

        <!-- 连接状态指示 -->


        <!-- 角色标签（多彩渐变） -->
        <div class="user-role-tag" v-if="userStore.roles.length > 0">
          <el-icon><UserFilled /></el-icon>
          <span>{{ userStore.roles[0].roleName }}</span>
        </div>

        <!-- 用户下拉菜单 -->
        <el-dropdown trigger="hover" class="user-dropdown">
          <div class="user-info">
            <div class="avatar-wrap">
              <el-avatar
                  :size="36"
                  class="user-avatar"
                  :src="userStore.userInfo?.avatar">
                {{(userStore.userInfo?.username || 'U').charAt(0).toUpperCase()}}
              </el-avatar>
              <span class="avatar-ring"></span>
            </div>
            <div class="user-detail">
              <span class="user-name">
                {{ userStore.userInfo?.nickName ? userStore.userInfo.nickName : userStore.userInfo?.username || '用户' }}
              </span>
              <span class="user-account">@{{ userStore.userInfo?.username }}</span>
            </div>
            <el-icon class="arrow-icon"><ArrowDown/></el-icon>
          </div>

          <template #dropdown>
            <el-dropdown-menu class="user-dropdown-menu">
              <el-dropdown-item class="dropdown-header" disabled>
                <div class="drop-user-info">
                  <div>
                    <div class="drop-name">{{ userStore.userInfo?.nickName || userStore.userInfo?.username }}</div>
                    <div class="drop-role">{{ userStore.roles[0]?.roleName }}</div>
                  </div>
                </div>
              </el-dropdown-item>
              <el-dropdown-item class="profile-item" @click="openProfileDialog">
                <el-icon><User /></el-icon>
                <span>个人中心</span>
              </el-dropdown-item>
              <el-dropdown-item divided class="logout-item" @click="handleLogout">
                <el-icon><SwitchButton/></el-icon>
                <span>退出登录</span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <!-- ========== 下方区域（侧边栏感应区 + 悬浮侧边栏 + 内容区） ========== -->
    <div class="layout-body" ref="layoutBodyRef">

      <!-- ① 鼠标感应区 -->
      <div
          class="sidebar-trigger"
          @mouseenter="onTriggerEnter"
          @mouseleave="onTriggerLeave">
        <div class="trigger-hint" v-if="!isSidebarVisible && !isPinned"></div>
        <!-- 新增：感应区顶部小箭头提示 -->
        <div class="trigger-arrow" v-if="!isSidebarVisible && !isPinned">
          <el-icon><ArrowRight /></el-icon>
        </div>
      </div>

      <!-- ② 悬浮磨砂侧边栏 -->
      <transition name="sidebar-slide">
        <div
            class="floating-sidebar"
            :class="{pinned: isPinned, visible: isSidebarVisible || isPinned}"
            v-show="isSidebarVisible || isPinned"
            @mouseenter="onSidebarEnter"
            @mouseleave="onSidebarLeave">

          <!-- 侧边栏装饰：渐变光晕 -->
          <div class="sidebar-decoration">
            <div class="deco-blob b1"></div>
            <div class="deco-blob b2"></div>
            <div class="deco-blob b3"></div>
            <div class="deco-noise"></div>
          </div>

          <!-- 顶部：迷你 Logo + 固定按钮 + 时间问候 -->
          <div class="sidebar-header">
            <div class="sidebar-logo">
              <div class="sb-logo-icon">
                <el-icon><Reading /></el-icon>
              </div>
              <div class="sb-logo-texts">
                <span class="sb-logo-title">eLibrary</span>
                <span class="sb-logo-sub">{{ currentGreeting }}，{{ displayName }}</span>
              </div>
            </div>

            <!-- 固定/取消固定按钮 -->
            <el-tooltip
                :content="isPinned ? '取消固定（悬浮模式）' : '固定菜单（常驻显示）'"
                placement="right"
                :show-after="300">
              <div
                  class="pin-btn"
                  :class="{active: isPinned}"
                  @click="togglePin">
                <el-icon v-if="isPinned"><Lock /></el-icon>
                <el-icon v-else><Unlock /></el-icon>
              </div>
            </el-tooltip>
          </div>

          <!-- 时间卡片（新增） -->
          <div class="sidebar-time-card">
            <div class="stc-time">{{ currentTimeText }}</div>
            <div class="stc-date">{{ currentDateText }}</div>
          </div>

          <!-- 分隔装饰线 -->
          <div class="sidebar-divider">
            <span class="divider-dot"></span>
            <span class="divider-line"></span>
            <span class="divider-label">导航菜单</span>
            <span class="divider-line reverse"></span>
          </div>

          <!-- 菜单滚动容器 -->
          <div class="sidebar-menu-scroll" ref="menuScrollRef">
            <el-menu
                router
                :default-active="$route.path"
                class="sidebar-menu"
                background-color="transparent"
                text-color="#4a5568"
                active-text-color="#ffffff"
                @select="onMenuSelect">
              <SideMenuTree :list="menuList" />
            </el-menu>
          </div>


        </div>
      </transition>

      <!-- ③ 固定时的占位 -->
      <div class="sidebar-placeholder" v-if="isPinned"></div>

      <!-- ④ 内容区（全新升级结构） -->
      <!--
        社交聊天模块（/chat/*）下，希望左侧消息栏 + 右侧聊天区都始终与视口等高（内容多时内部自己滚），
        而不是把外层 layout-main 顶长 → 整页跟着滚。
        通过 .chat-view 把 layout-main / content-shell 切到"固定剩余高度、自身不滚动"模式，
        让 ChatLayout / ChatSession / FriendList 的内部 overflow 真正生效。
      -->
      <div
          class="layout-main"
          :class="[
            {withPinned: isPinned},
            {'chat-view': isChatRoute}
          ]"
          ref="mainScrollRef"
          @scroll="onMainScroll">

        <!-- 4.1 页面 Hero 标题卡（毛玻璃大卡）。聊天模块下隐藏，避免进一步挤压内容区高度 -->
        <template v-if="!isChatRoute">
        </template>

        <!-- 4.2 真正内容外壳（圆角白卡 + 内边距） -->
        <div class="content-shell" :class="{'chat-view': isChatRoute}">
          <div class="shell-corner tl"></div>
          <div class="shell-corner tr"></div>
          <div class="shell-corner bl"></div>
          <div class="shell-corner br"></div>

          <!-- 聊天路由：再包一层圆角白壳，四周由外层 content-shell.chat-view 的 padding 留白。
               这样白壳的高度不会比父 layout-main 更高，彻底避免"进入会话壳整体上移被裁切"。
               ★ 2026-08-19 去掉 <transition> 包裹：page-slide 的 translateY(±14px) + blur + mode="out-in"
               在 ChatLayout 已经是 height:100%、overflow:hidden 的严格盒模型下，
               过渡"双组件同时存在的瞬间"会导致 chat 内部 flex 高度短暂重算，
               触发 Chrome 滚动锚把 body.scrollTop/layout-container.scrollTop 改掉 → 紫 header 被裁切。
               聊天路由用直接渲染（无过渡）即可避免这类偶发的"合成层回弹"。
          -->
          <div v-if="isChatRoute" class="chat-view-inner">
            <router-view />
          </div>
          <template v-else>
            <!-- 路由出口 + 过渡 -->
            <router-view v-slot="{Component}">
              <transition name="page-slide" mode="out-in">
                <component :is="Component" />
              </transition>
            </router-view>
          </template>
        </div>

      </div>
    </div>

    <!-- ===== 右下角：回到顶部按钮 ===== -->
    <transition name="fab-fade">
      <div
          class="back-to-top"
          v-show="showBackToTop"
          @click="scrollToTop"
          title="回到顶部">
        <div class="btt-ring"></div>
        <el-icon class="btt-icon"><Top /></el-icon>
      </div>
    </transition>
    <ProfileDialog v-model="showProfileDialog" />
  </div>
</template>

<script setup>
import {
  ArrowDown, ArrowRight, Collection, Compass, Lock, MagicStick, Reading,
  RefreshRight, SwitchButton, Top,User, Unlock, UserFilled
} from "@element-plus/icons-vue";
import { useUserStore } from "@/stores/user.js";
import { useRoute, useRouter } from "vue-router";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { authAPI } from "@/api/auth.js";
import { closeWebSocket, connectWebSocket } from "@/utils/websocket.js";
import SideMenuTree from "@/components/SideMenuTree.vue";
import { connectChatStomp, disconnectChatStomp } from "@/utils/chatStomp.js";
import ProfileDialog from "@/components/ProfileDialog.vue";

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const showProfileDialog = ref(false)
const openProfileDialog = () => { showProfileDialog.value = true }

/** 社交聊天路由范围：进入时外层滚动容器要切到"固定剩余高度 + 锁定根布局不位移"模式
 *  【必须写在"聊天路由根布局锁 watch/reset 工具函数"之前】否则 TDZ：Cannot access 'isChatRoute' before initialization */
const isChatRoute = computed(() => route.path && route.path.startsWith('/chat'))

// ===================== 聊天路由：根布局锁 =====================
/**
 * 进入聊天路由后，把 html/body/classList 加上 chat-root-lock：
 *   1) 钉死根页面在 viewport(0,0)，杜绝浏览器滚动恢复/非 100% 缩放/地址栏收缩；
 *   2) 同步把 html/document.body/layout-body/layout-main 的 scrollTop 重置 0；
 * 实测 5173：点击会话后 layout-header 的 getBoundingClientRect().top 会从 0 跳到 -25px，
 *          造成"整个 layout 向上移"。这个 watch 是最后一层兜底。
 */
// ===================== 聊天路由：根布局锁（2026-08-19 新版，无 position:fixed） =====================
/**
 * 实测 5173：点击会话后出现 body.scrollTop=55.65 + layout-container.scrollTop=25.04，
 *           叠加后紫 header rect.top = -80.7px（被"裁出"视窗）。
 *
 * 新策略（三保险，无全局 position:fixed 副作用）：
 *   [保险 1/CSS]  .layout-header { position: sticky; top:0 } — 合成层级钉死（最可靠）
 *   [保险 2/JS]   MutationObserver + requestAnimationFrame 持续清零 4 个关键 scrollTop — 捕捉 Chrome 滚动锚"暗改"
 *   [保险 3/事件] 会话切换/关会话派发 chat:layout-reset，多波 timeout 做最终兜底
 */
const layoutBodyRef = ref(null)

/**
 * 最严格的坐标归零。实测 body.scrollTop 即使溢出 hidden + contain:strict 仍会被 Chrome 改掉，
 * 所以这里不仅赋值 =0，还读一遍确认没被"异步回写"（必要时 setTimeout 再压一次）。
 */
const _resetChatRootPosition = (reason = '') => {
  try {
    let didAny = false
    if (typeof document !== 'undefined') {
      try { window.scrollTo(0, 0) } catch (_) {}
      const he = document.documentElement
      const be = document.body
      if (he && he.scrollTop !== 0) { he.scrollTop = 0; he.scrollLeft = 0; didAny = true }
      if (be && be.scrollTop !== 0) { be.scrollTop = 0; be.scrollLeft = 0; didAny = true }
      try { if (be && 'scrollTo' in be) be.scrollTo(0, 0) } catch (_) {}
    }
    const lb = layoutBodyRef.value
    if (lb && lb.scrollTop !== 0) { lb.scrollTop = 0; lb.scrollLeft = 0; didAny = true }
    const lm = mainScrollRef.value
    if (lm && lm.scrollTop !== 0) { lm.scrollTop = 0; lm.scrollLeft = 0; didAny = true }
    const lc = document && document.querySelector && document.querySelector('.layout-container')
    if (lc && lc.scrollTop !== 0) { lc.scrollTop = 0; lc.scrollLeft = 0; didAny = true }
    // 强制 reflow：锁定浏览器包含块坐标，防止后续合成层"回头"调整
    if (didAny) {
      void (lc && lc.offsetHeight)
      void (lb && lb.offsetHeight)
      void (typeof document !== 'undefined' && document.body && document.body.offsetHeight)
    }
    return didAny
  } catch (e) {
    console.warn('[Layout] reset chat root position failed:', e, reason)
    return false
  }
}

// ---------- 保险 2a：MutationObserver（聊天内部 DOM 任何变化→立即归零） ----------
let _chatMo = null
const _startChatMutationObserver = () => {
  if (_chatMo || typeof MutationObserver === 'undefined' || typeof document === 'undefined') return
  const lc = document.querySelector('.layout-container')
  if (!lc) return
  try {
    _chatMo = new MutationObserver(() => {
      // 消息 DOM 插入/删除 / side 宽度过渡 / 会话卡片高亮 → 都是 Chrome 滚动锚"作乱"的时机
      _resetChatRootPosition('mo')
    })
    _chatMo.observe(lc, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: false,
      attributeFilter: ['class', 'style', 'data-active']
    })
  } catch (e) {
    console.warn('[Layout] MutationObserver start failed:', e)
  }
}
const _stopChatMutationObserver = () => {
  if (_chatMo) {
    try { _chatMo.disconnect() } catch (_) {}
    _chatMo = null
  }
}

// ---------- 保险 2b：requestAnimationFrame 每帧轮询（最底层兜底） ----------
// Chrome 滚动锚（scrolling coordinator）有时会在 layout 之外的下一帧"异步回写" scrollTop，
// MutationObserver 捕获不到。用 rAF 每帧查 4 个字段，非零就归零——轻量（几微秒），100% 能抓到。
let _chatRafRunning = false
let _chatRafId = 0
const _chatRafTick = () => {
  if (!_chatRafRunning) return
  _resetChatRootPosition('raf')
  _chatRafId = (typeof requestAnimationFrame !== 'undefined')
      ? requestAnimationFrame(_chatRafTick)
      : setTimeout(_chatRafTick, 16)
}
const _startChatRafPoller = () => {
  if (_chatRafRunning) return
  _chatRafRunning = true
  // 启动前先重置一次
  _resetChatRootPosition('raf-start')
  // 立刻 schedule 第一次 tick
  _chatRafId = (typeof requestAnimationFrame !== 'undefined')
      ? requestAnimationFrame(_chatRafTick)
      : setTimeout(_chatRafTick, 16)
}
const _stopChatRafPoller = () => {
  _chatRafRunning = false
  if (_chatRafId) {
    try {
      (typeof cancelAnimationFrame !== 'undefined')
          ? cancelAnimationFrame(_chatRafId)
          : clearTimeout(_chatRafId)
    } catch (_) {}
    _chatRafId = 0
  }
}

// ---------- 保险 3：子组件（ChatSession/Sidebar）派发的 chat:layout-reset 事件 ----------
let _onChatLayoutReset = null
const _onChatLayoutResetHandler = () => {
  // 事件到达 → 立即+下一帧+4 个 timeout 兜底，覆盖"事件先到、DOM 还没改"这种竞争
  _resetChatRootPosition('evt')
  const rAF = (typeof requestAnimationFrame !== 'undefined') ? requestAnimationFrame : fn => setTimeout(fn, 16)
  rAF(() => _resetChatRootPosition('evt-raf1'))
  rAF(() => setTimeout(() => _resetChatRootPosition('evt-raf2'), 0))
  setTimeout(() => _resetChatRootPosition('evt-30'), 30)
  setTimeout(() => _resetChatRootPosition('evt-100'), 100)
  setTimeout(() => _resetChatRootPosition('evt-250'), 250)
  setTimeout(() => _resetChatRootPosition('evt-500'), 500)
}
const _bindChatResetListener = () => {
  if (typeof window === 'undefined' || _onChatLayoutReset) return
  _onChatLayoutReset = _onChatLayoutResetHandler
  window.addEventListener('chat:layout-reset', _onChatLayoutReset)
}
const _unbindChatResetListener = () => {
  if (_onChatLayoutReset && typeof window !== 'undefined') {
    window.removeEventListener('chat:layout-reset', _onChatLayoutReset)
    _onChatLayoutReset = null
  }
}

// ---------- 进入/离开聊天路由：toggle class + 启停 MO & rAF ----------
const _applyChatRootLock = (locked) => {
  if (typeof document === 'undefined') return
  const htmlEl = document.documentElement
  const bodyEl = document.body
  const cls = 'chat-root-lock'
  if (locked) {
    htmlEl.classList.add(cls)
    bodyEl.classList.add(cls)
    _bindChatResetListener()
    // 聊天路由下启动 MO + rAF 双保险
    nextTick(() => {
      _startChatMutationObserver()
      _startChatRafPoller()
    })
  } else {
    // 先停 rAF & MO，再移除 class，防"移除瞬间还被 rAF 归零导致的抖动"
    _stopChatRafPoller()
    _stopChatMutationObserver()
    _unbindChatResetListener()
    htmlEl.classList.remove(cls)
    bodyEl.classList.remove(cls)
  }
  // 最后统一多波兜底重置
  nextTick(() => {
    _resetChatRootPosition('apply-' + (locked ? 'lock' : 'unlock'))
    const rAF = (typeof requestAnimationFrame !== 'undefined') ? requestAnimationFrame : fn => setTimeout(fn, 16)
    rAF(() => _resetChatRootPosition('apply-raf'))
    setTimeout(() => _resetChatRootPosition('apply-60'), 60)
    setTimeout(() => _resetChatRootPosition('apply-200'), 200)
    setTimeout(() => _resetChatRootPosition('apply-400'), 400)
    setTimeout(() => _resetChatRootPosition('apply-800'), 800)
  })
}

watch(
    isChatRoute,
    (val, oldVal) => {
      if (val === oldVal) return
      _applyChatRootLock(!!val)
    },
    { flush: 'sync' }
)
onMounted(() => {
  if (isChatRoute.value) _applyChatRootLock(true)
})
onBeforeUnmount(() => {
  _applyChatRootLock(false)
})

// ===================== 悬浮侧边栏状态 =====================
const isSidebarVisible = ref(false)
const isPinned = ref(false)
let showTimer = null
let hideTimer = null
const SHOW_DELAY = 80
const HIDE_DELAY = 200

const menuScrollRef = ref(null)
const isScrollable = ref(false)

// 内容区滚动容器 + 回到顶部
const mainScrollRef = ref(null)
const showBackToTop = ref(false)
const BACK_TO_TOP_THRESHOLD = 160

// 刷新动画
const isRefreshing = ref(false)

// 显示名（昵称优先）
const displayName = computed(() => {
  const info = userStore.userInfo
  if (!info) return '读者'
  return info.nickName || info.username || '读者'
})

// （isChatRoute 已移到 script 顶部，因为 watch 需要先拿到它的引用）


// ===================== 实时时钟 & 问候语 =====================
const currentTimeText = ref('')
const currentDateText = ref('')
const currentGreeting = ref('你好')
let clockTimer = null

const updateClock = () => {
  const now = new Date()
  const h = now.getHours().toString().padStart(2, '0')
  const m = now.getMinutes().toString().padStart(2, '0')
  currentTimeText.value = `${h}:${m}`

  const y = now.getFullYear()
  const mo = (now.getMonth() + 1).toString().padStart(2, '0')
  const d = now.getDate().toString().padStart(2, '0')
  const weekMap = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  currentDateText.value = `${y}年${mo}月${d}日 ${weekMap[now.getDay()]}`

  const hour = now.getHours()
  if (hour < 5) currentGreeting.value = '夜深了'
  else if (hour < 9) currentGreeting.value = '早上好'
  else if (hour < 12) currentGreeting.value = '上午好'
  else if (hour < 14) currentGreeting.value = '中午好'
  else if (hour < 18) currentGreeting.value = '下午好'
  else if (hour < 22) currentGreeting.value = '晚上好'
  else currentGreeting.value = '夜深了'
}

// ===================== Hero 副标题动态生成 =====================
const heroSubtitleMap = {
  '/dashboard': '系统运行数据一览，实时掌握图书管理动态',
  '/book': '浩瀚书海，尽在掌握，快速检索您需要的图书',
  '/borrow': '记录每一次借阅与归还，让阅读有迹可循',
  '/chat': '与好友畅聊读书心得，分享阅读的快乐',
  '/system': '系统参数灵活配置，打造个性化管理平台',
  '/permission': '精细化权限管理，保障系统安全运行',
  '/user': '用户档案全生命周期管理，读者信息一目了然'
}
const getHeroSubtitle = () => {
  return heroSubtitleMap[route.path] || '开启智慧阅读之旅，享受高效便捷的图书管理服务'
}

// ===================== 侧边栏交互 =====================
const onTriggerEnter = () => {
  if (isPinned.value) return
  clearTimeout(hideTimer)
  showTimer = setTimeout(() => {
    isSidebarVisible.value = true
    nextTick(checkScrollable)
  }, SHOW_DELAY)
}
const onTriggerLeave = () => {
  if (isPinned.value) return
  clearTimeout(showTimer)
  hideTimer = setTimeout(() => {
    isSidebarVisible.value = false
  }, HIDE_DELAY)
}
const onSidebarEnter = () => {
  if (isPinned.value) return
  clearTimeout(hideTimer)
  isSidebarVisible.value = true
  nextTick(checkScrollable)
}
const onSidebarLeave = () => {
  if (isPinned.value) return
  clearTimeout(showTimer)
  hideTimer = setTimeout(() => {
    isSidebarVisible.value = false
  }, HIDE_DELAY)
}
const togglePin = () => {
  isPinned.value = !isPinned.value
  if (isPinned.value) {
    isSidebarVisible.value = true
    ElMessage({ message: '菜单已固定在左侧', type: 'success', duration: 1200, showClose: false })
  } else {
    ElMessage({ message: '菜单已切换为悬浮模式', type: 'info', duration: 1200, showClose: false })
  }
  nextTick(checkScrollable)
}
const onMenuSelect = () => {
  if (!isPinned.value) {
    setTimeout(() => { isSidebarVisible.value = false }, 300)
  }
}
const checkScrollable = () => {
  const el = menuScrollRef.value
  if (!el) return
  isScrollable.value = el.scrollHeight > el.clientHeight + 2
}
const onWindowResize = () => {
  if (isPinned.value || isSidebarVisible.value) checkScrollable()
}

// ===================== 动态菜单 =====================
const menuList = computed(() => {
  const allPermissions = userStore.permissions || []
  const filterMenus = (list) => {
    return list
        .filter(p => p.type === 1 || p.type === 3)
        .map(p => ({
          ...p,
          children: p.children && p.children.length > 0 ? filterMenus(p.children) : []
        }))
        .filter(p => {
          const hasChildren = p.children && p.children.length > 0
          const hasPath = p.path && p.path.trim() !== ''
          return hasChildren || hasPath
        })
  }
  return filterMenus(allPermissions)
})
watch(menuList, () => {
  if (isPinned.value || isSidebarVisible.value) nextTick(checkScrollable)
}, { deep: true })

// ===================== 内容区滚动监听（回到顶部按钮） =====================
const onMainScroll = (e) => {
  const scrollTop = e.target.scrollTop
  showBackToTop.value = scrollTop > BACK_TO_TOP_THRESHOLD
}
const scrollToTop = () => {
  const el = mainScrollRef.value
  if (!el) return
  el.scrollTo({ top: 0, behavior: 'smooth' })
}

// ===================== 刷新当前页面 =====================
const refreshPage = async () => {
  if (isRefreshing.value) return
  isRefreshing.value = true
  try {
    // 用 replace + 再 push 实现刷新（保留当前路径）
    const currentPath = route.fullPath
    await router.replace('/redirect-empty')
    await nextTick()
    await router.replace(currentPath)
    ElMessage({ message: '页面已刷新', type: 'success', duration: 1000, showClose: false })
  } catch (e) {
    // 兜底：强制重载
    window.location.reload()
  } finally {
    setTimeout(() => { isRefreshing.value = false }, 700)
  }
}

// ===================== 生命周期 =====================
onMounted(() => {
  connectWebSocket()
  connectChatStomp()
  window.addEventListener('resize', onWindowResize)
  // 启动时钟
  updateClock()
  clockTimer = setInterval(updateClock, 30 * 1000) // 每30秒更新一次
})
onBeforeUnmount(() => {
  closeWebSocket(false)
  disconnectChatStomp()
  window.removeEventListener('resize', onWindowResize)
  clearTimeout(showTimer)
  clearTimeout(hideTimer)
  if (clockTimer) clearInterval(clockTimer)
})

// ===================== 退出登录 =====================
const handleLogout = () => {
  ElMessageBox.confirm(
      '确定要退出登录吗？当前会话将会结束。',
      '退出登录',
      { confirmButtonText: '确定退出', cancelButtonText: '取消', type: 'warning' }
  ).then(async () => {
    try { await authAPI.logout() } catch (error) { console.error('退出登录失败', error) }
    userStore.clearUser()
    ElMessage.success('已退出登录')
    await router.push('/login')
  }).catch(() => {})
}
</script>

<style scoped>
/* =========================================================
   0. 全局背景装饰
   ========================================================= */
.layout-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background:
      radial-gradient(ellipse 80% 60% at 15% -10%, rgba(102, 126, 234, 0.14), transparent 60%),
      radial-gradient(ellipse 60% 50% at 110% 110%, rgba(240, 147, 251, 0.1), transparent 55%),
      linear-gradient(180deg, #f5f7fb 0%, #eef2f7 40%, #f0f3fa 100%);
  overflow: hidden;
  /* ★ 明确 relative + top:0，防止 flex 锚点计算把整个子链向上拉（实测 -55px） */
  position: relative;
  top: 0 !important;
  /*
    ★ 2026-08-19 实测升级：
    - contain: strict (size+style+layout+paint)：子 DOM 尺寸/变换绝对不会"反向"修改父容器滚动/布局坐标
    - overflow-anchor: none：禁用 Chrome scroll anchoring（之前 lcST=25px 就是这个导致的）
    - translateZ(0) + isolation:isolate：继续保持独立合成层 + 独立层叠上下文
  */
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  isolation: isolate;
  contain: strict;
  overflow-anchor: none !important;
  -webkit-overflow-anchoring: none !important;
  will-change: transform;
  /* 再保险：显式声明 scrollTop 应该为 0（浏览器 hint） */
  scroll-behavior: auto !important;
}

.bg-decoration {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}

/* 背景细网格 */
.bg-grid {
  position: absolute;
  inset: 0;
  background-image:
      linear-gradient(rgba(102, 126, 234, 0.05) 1px, transparent 1px),
      linear-gradient(90deg, rgba(102, 126, 234, 0.05) 1px, transparent 1px);
  background-size: 42px 42px;
  mask-image: radial-gradient(ellipse at center, #000 30%, transparent 80%);
  -webkit-mask-image: radial-gradient(ellipse at center, #000 30%, transparent 80%);
  mask-image: radial-gradient(ellipse at center, #000 30%, transparent 80%);
}

/* 右下角水印 */
.bg-watermark {
  position: absolute;
  right: 40px;
  bottom: 40px;
  font-size: 120px;
  font-weight: 900;
  color: rgba(102, 126, 234, 0.04);
  letter-spacing: 4px;
  transform: rotate(-15deg);
  user-select: none;
  pointer-events: none;
  font-style: italic;
}

/* =========================================================
   1. 顶部栏
   ========================================================= */
.layout-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 76px;
  background: linear-gradient(135deg, #5b6fe0 0%, #6f4eb3 45%, #8b6bc9 75%, #a18cd1 100%);
  color: white;
  padding: 0 30px;
  box-shadow:
      0 6px 28px rgba(102, 126, 234, 0.32),
      0 2px 8px rgba(0, 0, 0, 0.06);
  /*
    ★★★ 2026-08-19 核心修复：sticky top:0
    实测：即使 layout-container.scrollTop=25 + body.scrollTop=55（被 Chrome 滚动锚偷偷改掉），
    position:sticky;top:0 的 header 仍会被合成层"钉"在滚动容器上沿，
    getBoundingClientRect().top 永远 = 0，不会出现 -80px 的裁切。
    这是 CSS 原生机制，比 JS scrollTop=0 归零可靠 1~2 个数量级。
    flex-shrink:0 防止 flex 布局压缩紫 header 的 76px 高度。
  */
  position: sticky;
  top: 0 !important;
  z-index: 50;
  flex-shrink: 0;
  overflow: hidden;
}

.header-decoration {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}
.deco-circle {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
}
.c1 { width: 300px; height: 300px; top: -150px; left: 26%; animation: float-slow 16s ease-in-out infinite; }
.c2 { width: 220px; height: 220px; top: -80px; right: 5%; background: rgba(240, 147, 251, 0.15); animation: float-slow 11s ease-in-out infinite reverse; }
.c3 { width: 140px; height: 140px; bottom: -45px; left: 6%; animation: float-slow 9s ease-in-out infinite; }
.c4 { width: 70px; height: 70px; bottom: 12px; right: 26%; background: rgba(74, 222, 128, 0.2); animation: float-slow 7s ease-in-out infinite reverse; }
.c5 { width: 46px; height: 46px; top: 40%; left: 3%; background: rgba(255, 255, 255, 0.14); animation: float-slow 8s ease-in-out infinite; }
@keyframes float-slow {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-22px) scale(1.1); }
}

/* 底部渐变衔接条 */
.header-bottom-connector {
  position: absolute;
  left: 0; right: 0; bottom: -1px;
  height: 30px;
  background: linear-gradient(180deg, rgba(102, 126, 234, 0.28) 0%, transparent 100%);
  pointer-events: none;
  z-index: 0;
}

/* 左侧 */
.header-left { display: flex; align-items: center; gap: 20px; position: relative; z-index: 1; }
.logo { display: flex; align-items: center; gap: 14px; }
.logo-icon-wrap {
  width: 46px; height: 46px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.22);
  backdrop-filter: blur(14px);
  display: flex; align-items: center; justify-content: center;
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.35);
  transition: transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.logo-icon-wrap:hover { transform: rotate(-8deg) scale(1.1) translateY(-2px); }
.logo-icon { font-size: 26px; }
.logo-text-group { display: flex; flex-direction: column; line-height: 1.1; }
.logo-text {
  font-size: 23px; font-weight: 800; letter-spacing: 1px;
  background: linear-gradient(135deg, #fff 0%, #fde4ff 50%, #e0d4ff 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
  text-shadow: 0 2px 14px rgba(0, 0, 0, 0.12);
}
.logo-subtitle { font-size: 11px; opacity: 0.82; letter-spacing: 0.5px; margin-top: 3px; }

/* 中间提示 */
.header-center-tip {
  display: flex; align-items: center; gap: 8px;
  padding: 9px 20px;
  background: rgba(255, 255, 255, 0.13);
  backdrop-filter: blur(14px);
  border-radius: 24px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  font-size: 12px;
  position: absolute; left: 50%; transform: translateX(-50%);
  z-index: 1;
  animation: tip-breathe 3s ease-in-out infinite;
}
@keyframes tip-breathe { 0%, 100% { opacity: 0.75; } 50% { opacity: 1; } }
.tip-icon { font-size: 14px; animation: tip-wiggle 2.2s ease-in-out infinite; }
@keyframes tip-wiggle {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(-14deg); }
  75% { transform: rotate(14deg); }
}
.tip-text { font-weight: 500; }

/* 右侧 */
.header-right { display: flex; align-items: center; gap: 14px; position: relative; z-index: 1; }

/* 快捷按钮 */
.header-quick-btn {
  width: 38px; height: 38px;
  border-radius: 12px;
  display: flex; align-items: center; justify-content: center;
  background: rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: white;
  font-size: 17px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.header-quick-btn:hover {
  background: rgba(255, 255, 255, 0.26);
  transform: translateY(-2px) rotate(12deg);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
}
.spin-anim { animation: spin-loop 0.7s linear; }
@keyframes spin-loop { from { transform: rotate(0deg);} to { transform: rotate(360deg);} }

/* 面包屑 */
.breadcrumb-card {
  display: flex; align-items: center; gap: 8px;
  padding: 9px 18px;
  background: rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(16px);
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  font-size: 13px;
  transition: transform 0.3s;
}
.breadcrumb-card:hover { transform: translateY(-1px); }
.breadcrumb-dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: #4ade80;
  box-shadow: 0 0 8px rgba(74, 222, 128, 0.6);
  animation: pulse-green 2s ease-in-out infinite;
}
@keyframes pulse-green {
  0%, 100% { opacity: 1; box-shadow: 0 0 4px rgba(74, 222, 128, 0.4); }
  50% { opacity: 0.8; box-shadow: 0 0 12px rgba(74, 222, 128, 0.8); }
}
.breadcrumb-label { font-weight: 600; }
.breadcrumb-path { font-size: 11px; opacity: 0.7; }

/* 连接状态 */
.conn-status {
  display: flex; align-items: center; gap: 5px;
  padding: 7px 14px;
  background: rgba(74, 222, 128, 0.16);
  border-radius: 22px;
  font-size: 11px;
  border: 1px solid rgba(74, 222, 128, 0.34);
}
.conn-dot { width: 6px; height: 6px; border-radius: 50%; }
.conn-dot.online {
  background: #4ade80;
  box-shadow: 0 0 6px rgba(74, 222, 128, 0.72);
  animation: pulse-green 2s ease-in-out infinite;
}
.conn-label { font-weight: 600; color: rgba(255, 255, 255, 0.95); }

/* 角色标签 */
.user-role-tag {
  display: flex; align-items: center; gap: 6px;
  background: rgba(255, 255, 255, 0.22);
  padding: 7px 16px; border-radius: 22px;
  font-size: 12px; font-weight: 600;
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.26);
  transition: transform 0.3s;
}
.user-role-tag:hover { transform: translateY(-1.5px); }

/* 用户信息 */
.user-dropdown :deep(.el-dropdown) { display: inline-flex; }
.user-info {
  display: flex; align-items: center; gap: 10px;
  cursor: pointer;
  padding: 7px 16px;
  border-radius: 18px;
  transition: all 0.38s cubic-bezier(0.4, 0, 0.2, 1);
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.22);
  backdrop-filter: blur(14px);
}
.user-info:hover {
  background: rgba(255, 255, 255, 0.28);
  transform: translateY(-2px) scale(1.015);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16);
}
.avatar-wrap { position: relative; }
.user-avatar {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%) !important;
  font-weight: 700; color: white !important;
  box-shadow: 0 3px 12px rgba(240, 147, 251, 0.46);
}
.avatar-ring {
  position: absolute; inset: -4px;
  border-radius: 50%;
  border: 2px dashed rgba(255, 255, 255, 0.5);
  pointer-events: none;
  animation: ring-spin 10s linear infinite;
}
@keyframes ring-spin { from { transform: rotate(0deg);} to { transform: rotate(360deg);} }
.user-detail { display: flex; flex-direction: column; line-height: 1.2; }
.user-name { font-size: 13px; font-weight: 600; }
.user-account { font-size: 10px; opacity: 0.8; margin-top: 2px; }
.arrow-icon { font-size: 12px; opacity: 0.88; margin-left: 2px; }

/* 下拉菜单 */
:deep(.user-dropdown-menu) {
  padding: 8px;
  border-radius: 18px !important;
  min-width: 250px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.16) !important;
  border: 1px solid #ebeef5 !important;
  backdrop-filter: blur(20px);
  background: rgba(255, 255, 255, 0.94) !important;
}
.dropdown-header {
  padding: 18px !important;
  cursor: default !important;
  background: linear-gradient(135deg, #f8f9ff 0%, #f3efff 60%, #fff0fa 100%);
  border-radius: 14px;
  margin-bottom: 4px;
}
.drop-user-info { display: flex; align-items: center; gap: 14px; line-height: 1.35; }
.drop-avatar {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%) !important;
  color: white !important; font-weight: 700;
  box-shadow: 0 3px 10px rgba(240, 147, 251, 0.4);
}
.drop-name { font-size: 14px; font-weight: 500; color: #303133; }
.drop-role {
  font-size: 11px; color: #667eea;
  background: rgba(102, 126, 234, 0.11);
  padding: 2px 10px; border-radius: 8px;
  margin-top: 5px; display: inline-block; font-weight: 600;
}
.drop-time {
  font-size: 11px; color: #718096;
  margin-top: 6px; display: flex; align-items: center; gap: 4px;
  opacity: 0.86;
}

.profile-item {
  display: flex; align-items: center; gap: 10px;
  padding: 12px 14px !important;
  border-radius: 12px;
  color: #667eea !important; font-weight: 600;
  transition: all 0.28s;
}
.profile-item:hover {
  background: rgba(102, 126, 234, 0.1) !important;
  transform: translateX(3px);
}

.logout-item {
  display: flex; align-items: center; gap: 10px;
  padding: 12px 14px !important;
  border-radius: 12px;
  color: #f5576c !important; font-weight: 600;
  transition: all 0.28s;
}
.logout-item:hover {
  background: rgba(245, 87, 108, 0.1) !important;
  transform: translateX(3px);
}

/* =========================================================
   2. 下方区域
   ========================================================= */
.layout-body {
  flex: 1;
  overflow: hidden;
  position: relative;
  display: flex;
  z-index: 1;
  /* 聊天页面里 lb 是 layout-header sticky 后的第二个滚动层级。
     加 contain + overflow-anchor 防其内部 chat 区域回流反向影响坐标。*/
  contain: layout paint;
  overflow-anchor: none;
  min-height: 0;          /* flex 子链允许收缩，必要条件 */
}

/* ===== 感应区 ===== */
.sidebar-trigger {
  position: absolute; left: 0; top: 0; bottom: 0;
  width: 22px;
  z-index: 5;
  cursor: pointer;
  background: transparent;
}
.trigger-hint {
  position: absolute;
  left: 5px;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 160px;
  border-radius: 4px;
  background: linear-gradient(
      180deg,
      transparent 0%,
      rgba(102, 126, 234, 0.5) 25%,
      rgba(118, 75, 162, 0.58) 50%,
      rgba(102, 126, 234, 0.5) 75%,
      transparent 100%
  );
  box-shadow: 0 0 18px rgba(102, 126, 234, 0.4);
  animation: hint-breathe-bar 2.4s ease-in-out infinite;
}
@keyframes hint-breathe-bar {
  0%, 100% { opacity: 0.45; height: 130px; }
  50% { opacity: 1; height: 180px; }
}
.trigger-arrow {
  position: absolute;
  left: 2px;
  top: calc(50% - 110px);
  color: #667eea;
  font-size: 13px;
  opacity: 0.7;
  animation: arrow-shift 1.6s ease-in-out infinite;
}
@keyframes arrow-shift {
  0%, 100% { transform: translateX(0); opacity: 0.5; }
  50% { transform: translateX(5px); opacity: 1; }
}

/* ===== 悬浮磨砂侧边栏 ===== */
.floating-sidebar {
  position: absolute;
  left: 14px;
  top: 20px;
  bottom: 20px;
  width: 248px;
  background: rgba(255, 255, 255, 0.66);
  backdrop-filter: blur(26px) saturate(190%);
  -webkit-backdrop-filter: blur(26px) saturate(190%);
  border: 1px solid rgba(255, 255, 255, 0.62);
  border-radius: 26px;
  box-shadow:
      0 10px 40px rgba(31, 45, 61, 0.14),
      0 3px 12px rgba(102, 126, 234, 0.1),
      inset 0 1px 0 rgba(255, 255, 255, 0.85);
  overflow: hidden;
  z-index: 20;
  display: flex;
  flex-direction: column;
}
.floating-sidebar.pinned {
  left: 0; top: 0; bottom: 0;
  width: 260px;
  border-radius: 0 28px 28px 0;
  border-left: none; border-top: none; border-bottom: none;
  background: rgba(255, 255, 255, 0.74);
  box-shadow:
      10px 0 40px rgba(31, 45, 61, 0.11),
      inset 0 1px 0 rgba(255, 255, 255, 0.85);
}

/* 侧边栏装饰 */
.sidebar-decoration { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.deco-blob {
  position: absolute; border-radius: 50%;
  filter: blur(44px); opacity: 0.52;
}
.b1 {
  width: 280px; height: 280px; top: -130px; left: -90px;
  background: radial-gradient(circle, rgba(102, 126, 234, 0.56), transparent 70%);
  animation: blob-move-1 14s ease-in-out infinite;
}
.b2 {
  width: 240px; height: 240px; bottom: -90px; right: -70px;
  background: radial-gradient(circle, rgba(240, 147, 251, 0.44), transparent 70%);
  animation: blob-move-2 17s ease-in-out infinite reverse;
}
.b3 {
  width: 180px; height: 180px; top: 40%; right: -60px;
  background: radial-gradient(circle, rgba(74, 222, 128, 0.28), transparent 70%);
  animation: blob-move-1 20s ease-in-out infinite reverse;
  opacity: 0.4;
}
@keyframes blob-move-1 {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(34px, 22px) scale(1.14); }
}
@keyframes blob-move-2 {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-28px, -34px) scale(1.12); }
}
.deco-noise {
  position: absolute; inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
  opacity: 0.7;
}

/* 侧边栏头部 */
.sidebar-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 18px 12px;
  position: relative; z-index: 1;
}
.sidebar-logo { display: flex; align-items: center; gap: 10px; }
.sb-logo-icon {
  width: 40px; height: 40px; border-radius: 14px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex; align-items: center; justify-content: center;
  color: white; font-size: 21px;
  box-shadow:
      0 5px 16px rgba(102, 126, 234, 0.42),
      inset 0 1px 0 rgba(255, 255, 255, 0.32);
  transition: transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.sb-logo-icon:hover { transform: rotate(-10deg) scale(1.08); }
.sb-logo-texts { display: flex; flex-direction: column; line-height: 1.18; }
.sb-logo-title {
  font-size: 17px; font-weight: 800;
  color: #1f2d3d; letter-spacing: 0.5px;
  background: linear-gradient(135deg, #1f2d3d 0%, #667eea 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
}
.sb-logo-sub {
  font-size: 10.5px; color: #718096;
  margin-top: 3px; font-weight: 500;
}

/* 固定按钮 */
.pin-btn {
  width: 34px; height: 34px; border-radius: 11px;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  background: rgba(113, 128, 150, 0.08);
  border: 1px solid rgba(113, 128, 150, 0.16);
  color: #718096; font-size: 14px;
}
.pin-btn:hover {
  background: rgba(102, 126, 234, 0.13);
  border-color: rgba(102, 126, 234, 0.3);
  color: #667eea;
  transform: translateY(-1.5px);
}
.pin-btn.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-color: transparent;
  color: white;
  box-shadow:
      0 4px 14px rgba(102, 126, 234, 0.44),
      inset 0 1px 0 rgba(255, 255, 255, 0.28);
  animation: pin-pulse 2.2s ease-in-out infinite;
}
@keyframes pin-pulse {
  0%, 100% { box-shadow: 0 4px 14px rgba(102, 126, 234, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.28); }
  50% { box-shadow: 0 4px 24px rgba(102, 126, 234, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.28); }
}

/* 时间卡片 */
.sidebar-time-card {
  margin: 6px 16px 12px;
  padding: 14px 16px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.08) 0%, rgba(118, 75, 162, 0.08) 100%);
  border: 1px solid rgba(102, 126, 234, 0.14);
  position: relative;
  z-index: 1;
  overflow: hidden;
}
.sidebar-time-card::before {
  content: '';
  position: absolute;
  top: -50%; right: -20%;
  width: 120px; height: 120px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(102, 126, 234, 0.2), transparent 70%);
}
.stc-time {
  font-size: 26px;
  font-weight: 800;
  letter-spacing: 1.5px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
  line-height: 1;
  position: relative;
  z-index: 1;
}
.stc-date {
  font-size: 11px;
  color: #4a5568;
  margin-top: 6px;
  font-weight: 500;
  position: relative;
  z-index: 1;
  opacity: 0.86;
}

/* 分隔线 升级 */
.sidebar-divider {
  display: flex; align-items: center;
  gap: 8px;
  padding: 4px 20px 8px;
  position: relative; z-index: 1;
}
.divider-dot {
  width: 7px; height: 7px; border-radius: 50%;
  background: linear-gradient(135deg, #667eea, #764ba2);
  box-shadow: 0 0 8px rgba(102, 126, 234, 0.55);
  flex-shrink: 0;
}
.divider-line {
  flex: 1; height: 1px;
  background: linear-gradient(90deg, rgba(102, 126, 234, 0.35), rgba(113, 128, 150, 0.15) 80%);
}
.divider-line.reverse {
  background: linear-gradient(90deg, rgba(113, 128, 150, 0.15), rgba(102, 126, 234, 0.35) 80%);
}
.divider-label {
  font-size: 10.5px;
  color: #718096;
  font-weight: 600;
  letter-spacing: 1px;
  opacity: 0.8;
}

/* 菜单滚动区 */
.sidebar-menu-scroll {
  flex: 1;
  overflow-y: auto; overflow-x: hidden;
  padding: 2px 12px 8px;
  position: relative; z-index: 1;
  scrollbar-width: thin;
  scrollbar-color: rgba(102, 126, 234, 0.38) transparent;
}
.sidebar-menu-scroll::-webkit-scrollbar { width: 6px; }
.sidebar-menu-scroll::-webkit-scrollbar-track { background: transparent; margin: 10px 0; }
.sidebar-menu-scroll::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, rgba(102, 126, 234, 0.34), rgba(118, 75, 162, 0.4));
  border-radius: 3px;
}
.sidebar-menu-scroll::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(180deg, rgba(102, 126, 234, 0.55), rgba(118, 75, 162, 0.6));
}

.sidebar-menu { border: none; background: transparent !important; }

:deep(.el-menu-item),
:deep(.el-sub-menu__title) {
  height: 44px; line-height: 44px;
  border-radius: 13px;
  margin: 3px 0 !important;
  font-weight: 500; font-size: 14px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
  position: relative; overflow: hidden;
}
:deep(.el-menu-item:hover),
:deep(.el-sub-menu__title:hover) {
  background-color: rgba(102, 126, 234, 0.11) !important;
  color: #2d3748 !important;
  transform: translateX(5px);
}
:deep(.el-menu-item:hover)::before,
:deep(.el-sub-menu__title:hover)::before {
  content: '';
  position: absolute;
  left: 0; top: 9px; bottom: 9px;
  width: 3px; border-radius: 0 3px 3px 0;
  background: linear-gradient(180deg, #667eea, #764ba2);
  box-shadow: 0 0 10px rgba(102, 126, 234, 0.55);
}
:deep(.el-menu-item .el-icon),
:deep(.el-sub-menu__title .el-icon) {
  font-size: 17px; margin-right: 11px;
  color: #667eea; opacity: 0.88;
}
:deep(.el-menu-item:hover .el-icon),
:deep(.el-sub-menu__title:hover .el-icon) {
  opacity: 1; transform: scale(1.14);
  transition: transform 0.3s;
}
:deep(.el-menu-item.is-active) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 55%, #a18cd1 100%) !important;
  color: white !important;
  border-radius: 15px !important;
  margin: 5px 0 !important;
  font-weight: 600;
  box-shadow:
      0 7px 20px rgba(102, 126, 234, 0.42),
      0 2px 6px rgba(118, 75, 162, 0.22),
      inset 0 1px 0 rgba(255, 255, 255, 0.28);
  transform: translateX(3px);
  position: relative;
}
:deep(.el-menu-item.is-active .el-icon) {
  color: white !important; opacity: 1 !important;
  filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.18));
}
:deep(.el-menu-item.is-active)::after {
  content: '';
  position: absolute;
  right: 11px; top: 50%; transform: translateY(-50%);
  width: 7px; height: 7px; border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 0 12px rgba(255, 255, 255, 0.85);
  animation: active-dot 1.8s ease-in-out infinite;
}
@keyframes active-dot {
  0%, 100% { transform: translateY(-50%) scale(1); opacity: 1; }
  50% { transform: translateY(-50%) scale(1.5); opacity: 0.6; }
}
:deep(.el-sub-menu .el-menu-item) {
  padding-left: 46px !important;
  height: 40px; line-height: 40px;
  font-size: 13.5px; border-radius: 11px;
}
:deep(.el-sub-menu .el-menu-item)::before { display: none; }
:deep(.el-sub-menu .el-menu-item:hover) {
  background-color: rgba(102, 126, 234, 0.09) !important;
}

/* 底部 */
.sidebar-footer {
  padding: 10px 16px 16px;
  position: relative; z-index: 1;
  border-top: 1px solid rgba(113, 128, 150, 0.12);
  background: linear-gradient(180deg, transparent, rgba(255, 255, 255, 0.5));
}
.scroll-hint {
  display: flex; align-items: center; justify-content: center; gap: 5px;
  font-size: 10px; color: #a0aec0;
  padding: 4px 0 8px;
}
.scroll-icon { font-size: 12px; animation: scroll-bounce 2s ease-in-out infinite; }
@keyframes scroll-bounce {
  0%, 100% { transform: translateY(0); opacity: 0.6; }
  50% { transform: translateY(4px); opacity: 1; }
}
.footer-quote {
  display: flex; align-items: center; justify-content: center; gap: 6px;
  padding: 6px 8px;
  font-size: 10.5px; color: #718096;
  opacity: 0.85;
  font-style: italic;
  font-weight: 500;
}
.footer-copy {
  text-align: center;
  font-size: 10px;
  color: #a0aec0;
  letter-spacing: 0.5px;
  font-weight: 500;
  margin-top: 6px;
}

/* 侧边栏进入/离开动画 */
.sidebar-slide-enter-active,
.sidebar-slide-leave-active {
  transition:
      left 0.42s cubic-bezier(0.34, 1.56, 0.64, 1),
      opacity 0.3s ease,
      transform 0.42s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.sidebar-slide-enter-from,
.sidebar-slide-leave-to {
  left: -280px !important;
  opacity: 0;
  transform: scale(0.95) rotateY(-6deg);
}

/* 固定占位 */
.sidebar-placeholder { width: 260px; flex-shrink: 0; }

/* =========================================================
   3. 内容区（全新升级）
   ========================================================= */
.layout-main {
  flex: 1;
  padding: 20px 26px 26px;
  overflow-y: auto; overflow-x: hidden;
  position: relative;
  z-index: 1;
  scrollbar-width: thin;
  scrollbar-color: rgba(102, 126, 234, 0.32) transparent;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.layout-main.withPinned { padding-left: 20px; }

/* 聊天模块：锁定 layout-main 到"剩余视口高度"，不让子内容把它顶长 */
.layout-main.chat-view {
  overflow: hidden;            /* 禁用外层滚动 */
  min-height: 0;               /* flex-child 允许收缩到比内容小，内部才能自己滚 */
  gap: 0;
  /*
    ★ 聊天模块使用"0 外边距 + content-shell 全尺寸填充"模式。
    之前 padding:10px 16px 是视觉余量，但配合 content-shell.chat-view 的 height:100%/flex:0 0 100%：
    height:100% 是相对父 content-box（不包含 padding），flex:0 0 100% 是相对父 main-size（包含 padding），
    两者基准不一致会让 shell 垂直溢出 20px → 顶部 content-shell 被上裁 10px（看起来"整个 layout 向上挪"）。
    改 padding:0 就能统一基准；给 border-radius / 视觉余白下沉到 content-shell.chat-view 自己。
  */
  padding: 0;
}
.layout-main.chat-view.withPinned { padding-left: 0; }

/* --- 3.1 Page Hero 标题卡 --- */
.page-hero-card {
  position: relative;
  padding: 26px 30px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.58);
  backdrop-filter: blur(22px) saturate(170%);
  -webkit-backdrop-filter: blur(22px) saturate(170%);
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow:
      0 6px 24px rgba(102, 126, 234, 0.08),
      0 2px 8px rgba(31, 45, 61, 0.04),
      inset 0 1px 0 rgba(255, 255, 255, 0.9);
  overflow: hidden;
  animation: hero-in 0.55s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes hero-in {
  from { opacity: 0; transform: translateY(-12px) scale(0.99); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.hero-decoration { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.hero-blob { position: absolute; border-radius: 50%; filter: blur(36px); }
.hb1 {
  width: 260px; height: 260px;
  top: -120px; right: -60px;
  background: radial-gradient(circle, rgba(102, 126, 234, 0.35), transparent 70%);
  animation: hero-blob-1 10s ease-in-out infinite;
}
.hb2 {
  width: 200px; height: 200px;
  bottom: -90px; left: -40px;
  background: radial-gradient(circle, rgba(240, 147, 251, 0.28), transparent 70%);
  animation: hero-blob-2 13s ease-in-out infinite reverse;
}
@keyframes hero-blob-1 {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-20px, 15px) scale(1.1); }
}
@keyframes hero-blob-2 {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(20px, -15px) scale(1.08); }
}
.hero-sparkles {
  position: absolute; inset: 0;
  background-image:
      radial-gradient(circle at 12% 30%, rgba(255, 255, 255, 0.6) 1px, transparent 1.5px),
      radial-gradient(circle at 75% 60%, rgba(255, 255, 255, 0.5) 1px, transparent 1.5px),
      radial-gradient(circle at 45% 80%, rgba(102, 126, 234, 0.4) 1px, transparent 1.5px),
      radial-gradient(circle at 88% 18%, rgba(240, 147, 251, 0.4) 1px, transparent 1.5px);
  background-size: 200px 200px, 240px 240px, 180px 180px, 220px 220px;
  opacity: 0.8;
  animation: sparkle-twinkle 4s ease-in-out infinite;
}
@keyframes sparkle-twinkle {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 1; }
}

.hero-content {
  position: relative; z-index: 1;
  display: flex; align-items: center; justify-content: space-between;
  gap: 24px;
}
.hero-left { flex: 1; min-width: 0; }
.hero-badge {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 5px 14px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.14), rgba(118, 75, 162, 0.12));
  border: 1px solid rgba(102, 126, 234, 0.2);
  border-radius: 18px;
  font-size: 11px;
  color: #667eea;
  font-weight: 600;
  letter-spacing: 0.5px;
  margin-bottom: 12px;
}
.hero-title {
  font-size: 30px;
  font-weight: 800;
  line-height: 1.15;
  margin: 0;
  color: #1f2d3d;
  background: linear-gradient(135deg, #1f2d3d 0%, #4a5568 30%, #667eea 80%, #764ba2 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
  letter-spacing: 0.5px;
}
.hero-subtitle {
  display: flex; align-items: center; gap: 7px;
  font-size: 13px; color: #718096;
  margin: 10px 0 0;
  font-weight: 500;
  line-height: 1.5;
  opacity: 0.92;
}
.hero-subtitle .el-icon { color: #667eea; opacity: 0.85; font-size: 15px; }

.hero-right { flex-shrink: 0; }
.hero-meta-card {
  display: flex; align-items: stretch;
  padding: 12px 10px;
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.85);
  border-radius: 18px;
  box-shadow: 0 4px 14px rgba(102, 126, 234, 0.08);
  min-width: 330px;
}
.hero-meta-card > div {
  padding: 4px 14px;
  display: flex; flex-direction: column; justify-content: center;
  gap: 4px;
  min-width: 0;
}
.hm-time-block { align-items: center; flex: 1; }
.hm-date-block { align-items: center; flex: 1.2; }
.hm-greet-block { align-items: center; flex: 0.9; }
.hm-label {
  font-size: 10px; color: #a0aec0;
  font-weight: 600; letter-spacing: 0.5px;
  text-transform: uppercase;
}
.hm-time {
  font-size: 22px; font-weight: 800;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
  letter-spacing: 1px; line-height: 1.1;
}
.hm-date {
  font-size: 12.5px; color: #4a5568;
  font-weight: 600; line-height: 1.3;
  text-align: center;
}
.hm-greet {
  font-size: 13px; color: #667eea;
  font-weight: 700;
}
.hm-divider {
  width: 1px;
  background: linear-gradient(180deg, transparent, rgba(102, 126, 234, 0.25), transparent);
  margin: 4px 0;
}

/* --- 3.2 内容外壳 --- */
.content-shell {
  flex: 1;
  position: relative;
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.85);
  border-radius: 20px;
  box-shadow:
      0 8px 32px rgba(31, 45, 61, 0.08),
      0 2px 8px rgba(102, 126, 234, 0.04),
      inset 0 1px 0 rgba(255, 255, 255, 0.95);
  padding: 24px 26px;
  overflow: visible;
  animation: shell-in 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) 0.06s both;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

/* 聊天模块：content-shell 需要占满 layout-main 给定的剩余高度，
 * 否则 .chat-layout 的 height:100% 没有基准。
 *
 * 根因修复（避免"进入会话 → 整体 layout 像向上移动、顶部/底部被裁切"）：
 *   之前我写的是『margin:10px + height:100%』：
 *     - height:100% 参考父 content-box；margin 在 height 之外又加 20px；
 *     - 子内容(聊天空态 / 大量消息气泡)渲染后，layout-main 仍然按"自己分配到的 flex 高度"做 overflow:hidden；
 *     - 结果是 content-shell 的总外盒高度 = layout-main 高度 + 20px margin，且子内容再多时浏览器有时会把 overflow 判定偏到上沿，
 *       看起来像"整个聊天壳向上挪出视窗"，尤其是从空态(矮内容)切换到会话态(高flex结构)那一刻。
 *
 *   现在改为：padding:10px + height:100% + max-height:100% + box-sizing:border-box。
 *     - height:100% 和 padding 在同一个 border-box 内，壳的外盒高度严格等于 layout-main 高度，
 *       不会再出现上下外溢 → 也就不会出现父裁切后"壳向上偏"的视觉。
 *   同时保持 shell-in 动画对 chat-view 关闭，避免 translateY 叠加到"100% 高度锁定 + overflow:hidden"的壳上。
 */
.content-shell.chat-view {
  height: 100%;
  max-height: 100%;
  flex: 1 1 100%;
  /* 内边距做视觉留白，不再用外边距参与盒模型竞争 */
  padding: 10px;
  margin: 0;
  overflow: hidden;
  border-radius: 0;            /* 外层壳用 0，里面由 .chat-view-inner 再画圆角 */
  animation: none !important;
  transform: none !important;
  box-sizing: border-box;
  /* box-sizing 生效前提下，min-height 也按 border-box 算，防偶发越界 */
  min-height: 0;
}

/* 聊天模块：在 content-shell 里再包一层圆角卡，负责真正的"聊天内容区外壳"。
 * 这样四周 10px 的 padding 就变成了圆角壳外的留白，和原来的『margin:10px + 圆角壳』
 * 视觉效果一致，但高度不会再溢出父容器。*/
.chat-view-inner {
  height: 100%;
  width: 100%;
  border-radius: 16px;
  overflow: hidden;
  background: #ffffff;
  box-shadow: 0 6px 28px rgba(31, 45, 61, 0.06), 0 1px 6px rgba(102, 126, 234, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.9);
  position: relative;
}

/* 聊天模式下，4 个角的装饰小括号要往内贴近 .chat-view-inner 的左上角等，
 * 原先 10px 是贴"非 chat-view 的 content-shell 外壳角"，现在 chat-view 的壳角在外边
 * (padding 外=layout-main 边界)，所以 4 个括号要移动 padding:10px 距离贴内圆角。*/
.content-shell.chat-view .shell-corner.tl { top: 10px;  left: 10px; }
.content-shell.chat-view .shell-corner.tr { top: 10px;  right: 10px; }
.content-shell.chat-view .shell-corner.bl { bottom: 10px; left: 10px; }
.content-shell.chat-view .shell-corner.br { bottom: 10px; right: 10px; }

/* 非聊天路由下，角标 10px 仍是贴 content-shell 的外边(20px 圆角卡的视觉边)，保持默认不变。*/

@keyframes shell-in {
  from { opacity: 0; transform: translateY(10px) scale(0.995); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.shell-corner {
  position: absolute;
  width: 18px; height: 18px;
  border: 2px solid rgba(102, 126, 234, 0.35);
  opacity: 0.7;
  pointer-events: none;
}
.shell-corner.tl { top: 10px; left: 10px; border-right: none; border-bottom: none; border-radius: 6px 0 0 0; }
.shell-corner.tr { top: 10px; right: 10px; border-left: none; border-bottom: none; border-radius: 0 6px 0 0; }
.shell-corner.bl { bottom: 10px; left: 10px; border-right: none; border-top: none; border-radius: 0 0 0 6px; }
.shell-corner.br { bottom: 10px; right: 10px; border-left: none; border-top: none; border-radius: 0 0 6px 0; }

/* 页面切换动画（增强版） */
.page-slide-enter-active,
.page-slide-leave-active {
  transition: all 0.48s cubic-bezier(0.4, 0, 0.2, 1);
}
.page-slide-enter-from {
  opacity: 0;
  transform: translateY(18px) scale(0.99);
  filter: blur(3px);
}
.page-slide-leave-to {
  opacity: 0;
  transform: translateY(-14px) scale(0.995);
  filter: blur(2px);
}

/* 内容区滚动条 */
.layout-main::-webkit-scrollbar { width: 10px; height: 10px; }
.layout-main::-webkit-scrollbar-track { background: transparent; margin: 14px 0; }
.layout-main::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, rgba(102, 126, 234, 0.32), rgba(118, 75, 162, 0.36));
  border-radius: 5px;
  border: 2px solid transparent;
  background-clip: padding-box;
}
.layout-main::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(180deg, rgba(102, 126, 234, 0.5), rgba(118, 75, 162, 0.55));
  background-clip: padding-box;
}

/* =========================================================
   4. 右下角：回到顶部 FAB
   ========================================================= */
.back-to-top {
  position: fixed;
  right: 30px;
  bottom: 34px;
  width: 48px; height: 48px;
  border-radius: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 60%, #a18cd1 100%);
  display: flex; align-items: center; justify-content: center;
  color: white;
  cursor: pointer;
  z-index: 50;
  box-shadow:
      0 8px 24px rgba(102, 126, 234, 0.45),
      0 2px 6px rgba(118, 75, 162, 0.25),
      inset 0 1px 0 rgba(255, 255, 255, 0.3);
  transition: all 0.38s cubic-bezier(0.34, 1.56, 0.64, 1);
  overflow: visible;
}
.back-to-top:hover {
  transform: translateY(-4px) scale(1.08);
  box-shadow:
      0 12px 32px rgba(102, 126, 234, 0.55),
      0 4px 10px rgba(118, 75, 162, 0.3),
      inset 0 1px 0 rgba(255, 255, 255, 0.3);
}
.back-to-top:active {
  transform: translateY(0) scale(1.02);
}
.btt-icon {
  font-size: 20px;
  animation: btt-bounce 2.4s ease-in-out infinite;
}
@keyframes btt-bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}
.btt-ring {
  position: absolute;
  inset: -6px;
  border-radius: 20px;
  border: 2px solid rgba(102, 126, 234, 0.4);
  animation: btt-ring 2.2s ease-out infinite;
  pointer-events: none;
}
@keyframes btt-ring {
  0% { transform: scale(1); opacity: 0.9; }
  100% { transform: scale(1.35); opacity: 0; }
}
.fab-fade-enter-active,
.fab-fade-leave-active {
  transition: all 0.38s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.fab-fade-enter-from,
.fab-fade-leave-to {
  opacity: 0;
  transform: translateY(16px) scale(0.88);
}

/* =========================================================
   5. 响应式
   ========================================================= */
@media (max-width: 1280px) {
  .hero-meta-card { min-width: 280px; }
  .hm-time { font-size: 19px; }
}
@media (max-width: 1100px) {
  .header-center-tip { display: none; }
  .hero-right { display: none; }
}
@media (max-width: 992px) {
  .breadcrumb-card, .conn-status, .user-role-tag { display: none; }
  .logo-subtitle { display: none; }
  .user-detail { display: none; }
  .floating-sidebar { width: 228px; }
  .floating-sidebar.pinned { width: 228px; }
  .sidebar-placeholder { width: 228px; }
  .hero-title { font-size: 24px; }
  .content-shell { padding: 18px; }
}
@media (max-width: 640px) {
  .layout-header { padding: 0 16px; height: 66px; }
  .logo-icon-wrap { width: 40px; height: 40px; }
  .logo-icon { font-size: 22px; }
  .logo-text { font-size: 18px; }
  .layout-main { padding: 14px; gap: 14px; }
  .page-hero-card { padding: 18px 18px; border-radius: 18px; }
  .hero-title { font-size: 20px; }
  .content-shell { padding: 14px; border-radius: 16px; }
  .back-to-top { right: 18px; bottom: 22px; width: 44px; height: 44px; }
}
</style>

<!--
  【聊天路由轻量滚动锁】
  ★ 2026-08-19 移除 position: fixed 方案（实测会导致"进入→好的→点击会话→坏的→切回空态仍坏"时有时无，
     且离开聊天路由时不移除干净会影响图书/借阅等其它页面正常滚动）。
  新方案：
    1) html/body 保持 static 默认定位 + 100vw/100vh 尺寸 + overflow:hidden，避免全局副作用；
    2) layout-header 用 position:sticky; top:0（CSS 原生钉死，合成层级别可靠）；
    3) JS 端用 MutationObserver + requestAnimationFrame 持续把 bodyST/lcST/lbST/lmST 归零，
       把 Chrome 滚动锚（scroll anchoring）偷偷改掉的 scrollTop 压回去；
    4) 会话切换/关会话事件触发多波 reset 做最终兜底。
-->
<style>
html.chat-root-lock,
body.chat-root-lock {
  /* 不再用 position:fixed，只锁尺寸和溢出 */
  width: 100vw !important;
  height: 100vh !important;
  max-width: 100vw !important;
  max-height: 100vh !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
  /* contain:strict 保证内部子元素的布局/尺寸变化绝对不反向影响根 */
  contain: strict !important;
  /* 禁用 Chrome 滚动锚（这是 body.scrollTop=55.65 的直接元凶） */
  overflow-anchor: none !important;
  -webkit-overflow-anchoring: none !important;
  scroll-behavior: auto !important;
}
body.chat-root-lock #app {
  width: 100vw !important;
  height: 100vh !important;
  max-width: 100vw !important;
  max-height: 100vh !important;
  display: block !important;
  overflow: hidden !important;
  transform: translateZ(0);
  contain: strict;
  overflow-anchor: none;
  -webkit-overflow-anchoring: none;
}
</style>
