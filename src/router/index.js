import { createRouter, createWebHistory } from 'vue-router'
import {useUserStore} from "@/stores/user.js";
import {authAPI} from "@/api/auth.js";

/**
 * 路由配置
 *
 * 【作用】
 * 定义前端页面跳转规则：URL 路径 → 对应的 Vue 组件
 *
 * 【路由守卫 beforeEach】
 * 每次跳转页面前都会执行，用于权限控制：
 * - 访问需要登录的页面，但没 Token → 强制跳转登录页
 * - 已登录用户访问登录页 → 跳转首页
 */

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/Login.vue'),
      meta: {requiresAuth: false}
    },
    {
      path:'/register',
      name:'Register',
      component:()=>import('@/views/Register.vue'),
      meta:{requiresAuth:false}
    },
    {
      path:'/',
      name:'Home',
      component:()=>import('@/layout/Layout.vue'),
      meta:{requiresAuth: true},
      children:[
        {
          path:'book',
          name:'BookList',
          component:()=>import('@/views/book/BookList.vue'),
          meta:{requiresAuth:true,title:'图书管理'}
        },
        {
          path:'category',
          name:'CategoryList',
          component:()=>import('@/views/category/CategoryList.vue'),
          meta:{requiresAuth: true,title:'分类管理'}
        },
        {
          path:'user',
          name:'UserList',
          component:()=>import('@/views/user/UserList.vue'),
          meta:{requiresAuth: true,title:'用户管理'}
        },
        {
          path:'announcement',
          name:'AnnouncementList',
          component:()=>import('@/views/announcement/AnnouncementList.vue'),
          meta:{requiresAuth: true,title:'公告管理'}
        },
        {
          path:'log',
          name:'OperationLogList',
          component:()=>import('@/views/log/OperationLogList.vue'),
          meta:{requiresAuth: true,title:'操作日志'}
        },
        {
          path:'borrow',
          name:'BorrowList',
          component:()=>import('@/views/borrow/BorrowList.vue'),
          meta:{requiresAuth: true,title:'借阅管理'}
        },
        {
          path:'config',
          name:'SystemConfig',
          component:()=>import('@/views/config/SystemConfig.vue'),
          meta:{requiresAuth:true,title:'系统配置'}
        },
        {
          path:'role',
          name:'RoleList',
          component:()=>import('@/views/role/RoleList.vue'),
          meta:{requiresAuth:true,title:'角色管理',icon:'UserFilled'}
        },
        {
          path:'permission',
          name:'PermissionList',
          component:()=>import('@/views/permission/PermissionList.vue'),
          meta:{requiresAuth:true,title:'权限管理',icon:'Lock'}
        },
        {
          path:'chat',
          name:'ChatLayout',
          component:()=>import('@/views/chat/ChatLayout.vue'),
          meta:{requiresAuth:true,title:'社交聊天'},
          redirect:'/chat/session',
          children:[
            {
              path:'friends',
              name:'FriendList',
              component:()=>import('@/views/chat/FriendList.vue'),
              meta:{requiresAuth:true,title:'好友管理'}
            },
            {
              path:'session',
              name:'ChatSession',
              component:()=>import('@/views/chat/ChatSession.vue'),
              meta:{requiresAuth:true,title:'私聊会话'}
            }]
        }
      ]
    }
  ]
})

/**
 * 全局前置守卫（异步阻塞式）
 *
 * 【改造点】把"拉用户信息"从 App.vue onMounted 挪到这里
 *   - 守卫是 async 的，目标页面在 await 完成后才渲染
 *   - 保证目标页面 onMounted 触发时，userInfo 一定就绪
 *   - 顺带校验 token 有效性：失效则清空 + 跳登录，不用等业务 API 报 401
 *
 * 【执行时机】
 *   - 刷新页面：Pinia 重置，token 从 localStorage 恢复，userInfo 为 null → 触发拉取
 *   - SPA 内部跳转：userInfo 已在内存 → 跳过拉取，直接放行
 *   - 未登录访问受保护页：没 token → 跳登录（带 redirect 参数）
 *   - token 失效：/auth/me 报 401 → 清空 + 跳登录
 *
 * @param to 目标路由
 * @param from 离开路由
 * @returns {string|true|void} 返回路径表示重定向，true/void 表示放行
 */
router.beforeEach(async (to,from)=>{
  const userStore = useUserStore()
  if(!to.meta.requiresAuth){
    if((to.path==='/login'||to.path==='/register')&&userStore.isLoggedIn){
      return '/'
    }
    return true
  }

  // 2. 需要登录但没 token → 跳登录页（带 redirect，登录后跳回原页面）
  if(!userStore.isLoggedIn){
    return {path:'/login',query:{redirect :to.fullPath}}
  }

  if(!userStore.userInfo){
    try{
      const userInfo = await authAPI.getCurrentUser()
      userStore.setUserInfo(userInfo)
      return true
    }catch (e) {
      userStore.clearUser()
      return {path:'/login' ,query:{redirect:to.fullPath}}
    }
  }
  userStore.extractPermissionCodes(userStore.permissions)
  return true
})

export default router
