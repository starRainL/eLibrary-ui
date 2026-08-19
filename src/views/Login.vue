<!--
  登录页面
  路由路径：/login
  作用：用户输入用户名密码，调后端 /auth/login 获取 Token，再调 /auth/me 获取用户信息
-->

<script setup>
// ref：Vue 3 的响应式函数，包装基本类型（字符串、数字、布尔值等）
// 用 .value 读取/修改，但在 template 中自动解包，直接用变量名
import {ref} from 'vue'

// useRouter：Vue Router 提供的方法，用于在代码中跳转页面
import {useRoute, useRouter} from "vue-router";

// 引入 Element Plus 的消息提示组件（页面右上角弹出的绿色/红色提示）
import {ElMessage} from "element-plus";

// 引入 API 接口和状态管理
import {authAPI} from "@/api/auth.js";
import {useUserStore} from "@/stores/user.js";

// 创建路由实例，后面用它来跳转页面
const router = useRouter()

// 新增 useRoute，用于读取 query.redirect
const route = useRoute()

// 创建 Pinia 用户状态实例，后面用它来存 Token 和用户信息
const userStore = useUserStore()

// ===================== 表单数据 =====================
// ref('') 创建一个响应式字符串，初始值为空,表单中输入的内容会自动同步到这两个变量
const loginForm = ref({
  username:'',
  password:''
})

// 表单引用，用于调用 Element Plus 表单的校验方法
const formRef = ref()

// ===================== 校验规则 =====================
// Element Plus 表单校验规则对象
// key 对应表单字段的 prop 属性，value 是规则数组
const rules = {
  username:[
      {required:true,message:"请输入用户名",trigger:'blur'}
    // required: 必填；trigger: 'blur' 表示失去焦点时触发校验
  ],
  password:[
    {required:true,message:'请输入密码',trigger:'blur'},
    {min:6,message:'密码至少6位',trigger:'blur'}
  ]
}

// ===================== 登录方法 =====================
// loading：控制登录按钮的加载状态（防止重复点击）
const loading = ref(false)

const handleLogin = ()=>{
  // 1. 先校验表单（validate 返回 Promise，校验失败会 reject）
  formRef.value.validate(async (valid)=>{
    if(!valid) return

    loading.value = true
    try{
      /*
        2. 调后端登录接口
        数据流转过程：
        loginForm.value → { username: 'admin', password: '123456' }
        → authApi.login() → request.post('/auth/login', data)
        → Axios 请求拦截器自动加 Token（这里还没登录，所以没有 Token）
        → 请求发到后端 POST /auth/login
        → 后端校验通过，返回 R.success(TokenVO)
        → Axios 响应拦截器剥掉外层 R，只返回 data（即 TokenVO）
        → tokenVO = { token: 'eyJ...', expiresIn: 86400 }
      */
      const tokenVO = await authAPI.login(loginForm.value)

      // 3. 把 Token 存到 Pinia（同时会存到 localStorage）
      userStore.setToken(tokenVO.token)

      /*
        4. 用 Token 拉取用户信息
        数据流转过程：
        authApi.getCurrentUser() → request.get('/auth/me')
        → Axios 请求拦截器从 Pinia 取出 Token，加到请求头
          Authorization: Bearer eyJ...
        → 后端 JwtInterceptor 拦截，校验 Token 通过
        → UserHolder 存入 userId
        → AuthController.getCurrentUser() 从 UserHolder 取 userId
        → 查数据库返回 UserVO
        → 响应拦截器剥掉 R，返回 UserVO
        → userInfo = { id: 1, username: 'admin', nickName: '张三', ... }
      */
      const userInfo = await authAPI.getCurrentUser()
      userStore.setUserInfo(userInfo)

      // 5. 提示登录成功
      ElMessage.success('登录成功')

      // 6. 跳转到首页
      const redirect = route.query.redirect || '/'
      await router.push(redirect)
    } catch(error){
      console.error('登录失败：',error)
    }finally{
      loading.value = false
    }
  })
}
// ===================== 跳转注册 =====================
const goRegister = ()=>{
  router.push('/register')
}
</script>

<template>
  <!--
   整个登录页面的外层容器
   使用 flex 布局让内容水平垂直居中
 -->
  <div class="layout">
    <div class="blank"></div>
    <div class="login-container">
      <!-- 登录卡片：Element Plus 的 el-card 组件，带白色背景和阴影 -->
      <el-card class="login-card">
        <!-- 卡片标题 -->
        <template #header>
          <div class="card-header">
            <h2>图书管理系统</h2>
          </div>
        </template>
        <!--
          el-form：Element Plus 表单组件
          :model：绑定表单数据对象
          :rules：绑定校验规则
          ref：表单引用，JS 中通过 formRef.value 拿到表单实例
          label-width：标签宽度
        -->
        <el-form ref="formRef" :model="loginForm" :rules="rules" label-width="80px">
          <!-- el-form-item：一个表单项，prop 对应 rules 中的 key -->
          <el-form-item label="用户名" prop="username" label-position="left">
            <!--
              el-input：输入框
              v-model：双向绑定，输入内容会自动同步到 loginForm.username
              placeholder：占位提示文字
            -->
            <el-input
                v-model="loginForm.username"
                placeholder="请输入用户名"
                clearable
            />
          </el-form-item>

          <el-form-item label="密码" prop="password" label-position="left">
            <!--
              show-password：显示小眼睛图标，可切换密码可见性
            -->
            <el-input
                v-model="loginForm.password"
                type="password"
                placeholder="请输入密码"
                show-password
                @keyup.enter="handleLogin"
            />
          </el-form-item>

          <!-- 操作按钮区域 -->
          <el-form-item class="no-label">
            <!--
              :loading：绑定加载状态，true 时按钮显示转圈动画并禁用
              @click：点击按钮触发 handleLogin 方法
            -->
            <el-button
                type="primary"
                :loading="loading"
                style="width:80%"
                @click="handleLogin"
            >
              登录
            </el-button>
          </el-form-item>

          <!-- 底部链接：切换到注册页 -->
          <div class="footer-link">
            还没有账号?
            <el-link type="primary" @click="goRegister">立即注册</el-link>
          </div>
        </el-form>


      </el-card>

    </div>

  </div>


</template>

<style scoped>
/*
  scoped：样式只作用于当前组件，不影响其他页面
*/
/* 登录页整体背景：灰色 + 全屏高度 + 居中 */
.layout{
  display: flex;
  justify-content: center;
  align-items: center;
  height:100vh;
  width:100%;
  background-image: url('@/assets/backgroundImg/login_bg.png');
  background-size: cover;
  background-position: center center;
  background-repeat: no-repeat;
}

.blank{
  flex:1;
}

.login-container{
  flex:1;
  display:flex;
  justify-content: center;
  align-items: center;
  height:100vh;
}

.login-card{
  width:420px;
}

.card-header{
  text-align: center;
}

.card-header h2{
  margin:0;
  font-size: 20px;
  color:#303133
}

.no-label :deep(.el-form-item__content){
  margin-left: 0 !important;
  justify-content: center !important;
}

.footer-link{
  display: flex;
  justify-content: center;   /* 水平居中 */
  align-items: center;       /* 垂直对齐（关键！解决高度不一致）*/
  gap: 4px;                  /* 两个元素之间的间距 */
  font-size: 14px;
  color: #909399;
  margin-top: 20px;
  padding-bottom: 10px;
}
</style>