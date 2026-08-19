<!--
  注册页面
  路由路径：/register
  作用：用户输入用户名、密码、确认密码，调后端 /auth/register 注册账号
-->
<template>
  <div class="layout">
    <div class="blank"></div>
    <div class="register-container">
      <el-card class="register-card">

        <template #header>
          <div class="card-header">
            <h2>用户注册</h2>
          </div>
        </template>

        <el-form ref="formRef" :model="registerForm" :rules="rules" label-width="100px">

          <el-form-item label="用户名" prop="username" label-position="left">
            <el-input
                v-model="registerForm.username"
                placeholder="请输入用户名"
                clearable
            />
          </el-form-item>

          <el-form-item label="密码" prop="password" label-position="left">
            <el-input
                v-model="registerForm.password"
                placeholder="请输入密码"
                type="password"
                show-password
            />
          </el-form-item>

          <el-form-item label="确认密码" prop="confirmPassword" label-position="left">
            <el-input
                v-model="registerForm.confirmPassword"
                placeholder="请再次输入密码"
                type="password"
                show-password
                @keyup.enter="handleRegister"
            />
          </el-form-item>

          <el-form-item class="no-label">
            <el-button
                type="primary"
                :loading="loading"
                style="width:80%"
                @click="handleRegister"

            >
              注册
            </el-button>
          </el-form-item>

          <div class="footer-link">
            已有账号？
            <el-link type="primary" @click="goLogin">返回登录</el-link>
          </div>

        </el-form>
      </el-card>

    </div>
  </div>

</template>

<script setup>
import {ref} from "vue";
import {useRouter} from "vue-router";
import {ElMessage} from "element-plus";
import {authAPI} from "@/api/auth.js";

const router =useRouter()

// ===================== 表单数据 =====================
const registerForm = ref({
  username:'',
  password:'',
  confirmPassword:''
})

const formRef = ref()

// ===================== 校验规则 =====================
const rules = {
  username:[
    {required:true,message:'请输入用户名',trigger:'blur'},
    {min:1,max:50,message:'用户名长度1-50',trigger: 'blur'}
  ],
  password:[
    {required:true,message:'请输入密码',trigger:'blur'},
    {min:6,message:'密码至少6位',trigger: 'blur'}
  ],
  confirmPassword:[
    {required:true,message:'请确认密码',trigger:'blur'},
    /*
      自定义校验：检查两次密码是否一致
      rule：当前规则对象（一般不用）
      value：当前输入框的值
      callback：校验完成回调，传 Error 表示失败，无参表示通过
    */
    {
      validator:(rule,value,callback)=>{
        if(value!==registerForm.value.password){
          callback(new Error('两次输入的密码不一致'))
        }else{
          callback()
        }
      },trigger:'blur'
    }
  ]
}

// ===================== 注册方法 =====================
const loading = ref(false)

const handleRegister = ()=>{
  formRef.value.validate(async (valid)=>{
    if(!valid) return

    loading.value = true
    try{
      /*
        调后端注册接口
        数据流转：
        registerForm.value → { username, password, confirmPassword }
        → authApi.register() → request.post('/auth/register', data)
        → 后端 AuthServiceImpl.register()
          - 校验两次密码是否一致
          - 校验用户名是否已存在
          - BCrypt 加密密码
          - 保存到数据库
        → 返回 R.success("注册成功")
        → 响应拦截器返回 "注册成功"
      */
      await authAPI.register(registerForm.value)

      ElMessage.success("注册成功，请登录")

      // 注册成功后跳转到登录页
      await router.push('/login')
    }catch(error){
      console.error('注册失败',error)
    }finally {
      loading.value = false
    }
  })
}

const goLogin = ()=>{
  router.push('/login')
}
</script>

<style scoped>
.layout{
  display: flex;
  justify-content: center;
  align-items: center;
  height:100vh;
  width:100%;
  background-image: url('@/assets/backgroundImg/register_bg.png');
  background-size: cover;
  background-position: center center;
  background-repeat: no-repeat;
}

.blank{
  flex:1;
}
.register-container{
  flex:1;
  display:flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
}

.register-card{
  width:420px;
}

.card-header{
  text-align: center;
}

.card-header h2{
  margin: 0;
  font-size: 20px;
  color:#303133;
}

/* 去掉按钮行的 label 占位，让按钮撑满整行 */
.no-label :deep(.el-form-item__content) {
  margin-left: 0 !important;
  justify-content: center;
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