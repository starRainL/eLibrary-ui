<template>
  <!--
    社交聊天容器（右侧"消息菜单栏"常驻，不随路由改变）
    - 左侧 chat-body：<router-view> 承载私聊会话页 / 好友管理页
    - 右侧 SidebarChat：消息会话列表 + 搜索 + （页脚）「我的好友」入口
    - 整体使用 flex 行，左右都是高度 100%，外层子页路由切换时右栏完全不重新渲染
  -->
  <div class="chat-layout">
    <div class="chat-body">
      <!--
        注意：不能包 <transition mode="out-in">
        - 旧路由 chat-body 为空（首渲染无任何子 vnode / 被前置守卫 return 时），
          out-in 的 leave 阶段没有旧 vnode 会让 Vue 的 transition 组件最终 keep alive 的新 vnode
          pending 在 enter-from 状态不挂真 DOM，结果就是「URL 变了但右侧完全空白」。
        - 这里直接用不带 key 的 RouterView，子页切换只做替换，满足需求即可。
      -->
      <router-view />
    </div>
    <SidebarChat />
  </div>
</template>

<script setup>
import { onMounted, onUnmounted } from 'vue'
import { connectChatStomp, disconnectChatStomp } from '@/utils/chatStomp.js'
import { useChatSessionStore } from '@/stores/chatSession.js'
import SidebarChat from './SidebarChat.vue'

const chatStore = useChatSessionStore()

onMounted(() => {
  try {
    connectChatStomp()
    // 全局保证 STOMP 会话级通知的订阅（由 Sidebar 也会调一次，但 store 内幂等，重复调无所谓）
    chatStore.ensureNotifySubscribed()
  } catch (e) {
    console.error('[ChatLayout] onMounted 初始化失败，详情页仍可降级使用', e)
  }
})

onUnmounted(() => {
  try {
    disconnectChatStomp()
    // 离开聊天模块时清理订阅，避免跨模块重复触发
    chatStore.disposeSubscriptions()
  } catch (e) {
    console.error('[ChatLayout] onUnmounted 清理异常', e)
  }
})
</script>

<style scoped>
.chat-layout {
  display: flex;
  flex-direction: row;
  align-items: stretch;
  height: 100%;
  background: #fff;
  overflow: hidden;
  box-sizing: border-box;
}
.chat-body {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  overflow: hidden;
  background: #fafafa;
  /* 侧栏在右侧 → 左侧 chat-body 贴左边，右边缘给一条分隔线由侧栏 border-left 承担 */
  border-right: none;
}
</style>
