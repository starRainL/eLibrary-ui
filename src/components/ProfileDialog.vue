<template>
  <el-dialog
      v-model="visible"
      width="540px"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
      class="profile-dialog"
      destroy-on-close>

    <!-- 弹窗装饰光晕 -->
    <div class="dialog-decoration">
      <div class="deco-blob b1"></div>
      <div class="deco-blob b2"></div>
      <div class="deco-blob b3"></div>
    </div>

    <!-- ===== 自定义标题栏 ===== -->
    <div class="custom-header">
      <div class="header-left">
        <div class="header-icon-wrap">
          <el-icon :size="22"><UserFilled /></el-icon>
        </div>
        <div>
          <div class="header-title">个人中心</div>
          <div class="header-subtitle">管理你的账户信息</div>
        </div>
      </div>
      <div class="header-close" @click="visible = false">
        <el-icon :size="18"><Close /></el-icon>
      </div>
    </div>

    <div class="profile-content">

      <!-- ===== 头像上传区（卡片式） ===== -->
      <div class="avatar-card">
        <div class="avatar-glow"></div>
        <div class="avatar-upload-wrap">
          <div class="avatar-ring-outer">
            <el-avatar
                :size="100"
                :src="form.avatarPreview || userStore.userInfo?.avatar"
                class="big-avatar">
              {{ (userStore.userInfo?.username || 'U').charAt(0).toUpperCase() }}
            </el-avatar>

            <input
                ref="fileInputRef"
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                style="display:none"
                @change="onFileSelected"/>

            <div class="avatar-mask" @click="triggerSelectFile">
              <el-icon :size="24"><Camera /></el-icon>
              <span>更换</span>
            </div>
          </div>

          <!-- 相机浮动按钮 -->
          <div class="camera-fab" @click="triggerSelectFile">
            <el-icon :size="14"><Camera /></el-icon>
          </div>
        </div>

        <div class="avatar-info">
          <div class="info-name">{{ userStore.userInfo?.nickName || userStore.userInfo?.username }}</div>
          <div class="info-role">{{ userStore.roles[0]?.roleName || '用户' }}</div>
          <div class="info-hint">
            <el-icon :size="11"><Picture /></el-icon>
            <span>JPG / PNG / GIF / WEBP · 最大 5MB</span>
          </div>
          <el-progress
              v-if="uploading"
              :percentage="uploadPercent"
              :stroke-width="5"
              class="upload-progress"
              status="success"/>
        </div>
      </div>

      <!-- ===== 基本信息 ===== -->
      <div class="section-label">
        <div class="section-dot"></div>
        <span>基本信息</span>
      </div>

      <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-width="76px"
          label-position="right"
          class="profile-form">

        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" disabled>
            <template #prepend><el-icon><User /></el-icon></template>
          </el-input>
        </el-form-item>

        <el-form-item label="昵称" prop="nickName">
          <el-input v-model="form.nickName" placeholder="请输入昵称" maxlength="40" show-word-limit>
            <template #prepend><el-icon><UserFilled /></el-icon></template>
          </el-input>
        </el-form-item>

        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入手机号" maxlength="11">
            <template #prepend><el-icon><Phone /></el-icon></template>
          </el-input>
        </el-form-item>

        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="请输入邮箱">
            <template #prepend><el-icon><Message /></el-icon></template>
          </el-input>
        </el-form-item>
      </el-form>

      <!-- ===== 安全设置 ===== -->
      <div class="section-label">
        <div class="section-dot dot-orange"></div>
        <span>安全设置</span>
        <em class="section-optional">不修改请留空</em>
      </div>

      <el-form
          ref="pwdFormRef"
          :model="form"
          :rules="pwdRules"
          label-width="76px"
          label-position="right"
          class="profile-form">

        <el-form-item label="旧密码" prop="oldPassword">
          <el-input v-model="form.oldPassword" type="password" show-password placeholder="请输入当前密码" maxlength="30">
            <template #prepend><el-icon><Lock /></el-icon></template>
          </el-input>
        </el-form-item>

        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="form.newPassword" type="password" show-password placeholder="6-30个字符" maxlength="30">
            <template #prepend><el-icon><Key /></el-icon></template>
          </el-input>
        </el-form-item>

        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input v-model="form.confirmPassword" type="password" show-password placeholder="请再次输入新密码" maxlength="30">
            <template #prepend><el-icon><Lock /></el-icon></template>
          </el-input>
        </el-form-item>
      </el-form>

    </div>

    <!-- ===== 底部按钮 ===== -->
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="visible = false" class="cancel-btn">取消</el-button>
        <el-button
            type="primary"
            :loading="saving"
            @click="handleSave"
            class="save-btn">
          <el-icon class="btn-icon"><Check /></el-icon>
          保存修改
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Camera, Check, Close, Key, Lock, Message, Phone, Picture, User, UserFilled
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user.js'
import { userAPI } from '@/api/user.js'


// ============== Props & Emits ==============
const props = defineProps({
  modelValue: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue'])

// 双向绑定 visible → v-model
const visible = ref(props.modelValue)
watch(() => props.modelValue, (val) => { visible.value = val })
watch(visible, (val) => { emit('update:modelValue', val) })

// ============== Store ==============
const userStore = useUserStore()

// ============== Refs ==============
const formRef = ref(null)
const pwdFormRef = ref(null)
const fileInputRef = ref(null)

// ============== State ==============
const uploading = ref(false)
const uploadPercent = ref(0)
const saving = ref(false)
const avatarChanged = ref(false)

// 表单数据
const form = reactive({
  username: '',
  nickName: '',
  phone: '',
  email: '',
  // 真实上传到COS后返回的Key（存数据库用）
  avatar: '',
  // 前端实时预览用的URL（Blob URL或COS签名URL）
  avatarPreview: '',
  // 密码相关
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// ============== 表单校验规则 ==============
const rules = {
  nickName: [
    { max: 40, message: '昵称长度不能超过40个字符', trigger: 'blur' }
  ],
  phone: [
    { pattern: /^$|^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' }
  ],
  email: [
    {
      pattern: /^$|^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      message: '邮箱格式不正确',
      trigger: 'blur'
    }
  ]
}

// 密码校验规则（自定义确认密码校验器）
const validateConfirmPassword = (_rule, value, callback) => {
  if (form.newPassword && !value) {
    callback(new Error('请再次输入新密码'))
  } else if (value !== form.newPassword) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}
const pwdRules = {
  oldPassword: [
    // 如果新密码填了，旧密码就必填
    {
      validator: (_r, v, cb) => {
        if (form.newPassword && !v) cb(new Error('修改密码必须输入旧密码'))
        else cb()
      },
      trigger: 'blur'
    }
  ],
  newPassword: [
    {
      validator: (_r, v, cb) => {
        if (v && (v.length < 6 || v.length > 30)) cb(new Error('新密码长度必须是6-30个字符'))
        else cb()
      },
      trigger: 'blur'
    }
  ],
  confirmPassword: [
    { validator: validateConfirmPassword, trigger: 'blur' }
  ]
}

// ============== 打开弹窗时初始化表单 ==============
watch(visible, (val) => {
  if (val && userStore.userInfo) {
    form.username = userStore.userInfo.username || ''
    form.nickName = userStore.userInfo.nickName || ''
    form.phone = userStore.userInfo.phone || ''
    form.email = userStore.userInfo.email || ''
    // ★ 修复：不把 store 里的签名URL复制到 form.avatar
    // form.avatar 只在上传新头像后才存 COS Key
    form.avatar = ''
    form.avatarPreview = ''
    avatarChanged.value = false    // ← 重置标记
    form.oldPassword = ''
    form.newPassword = ''
    form.confirmPassword = ''
    nextTick(() => {
      formRef.value?.clearValidate()
      pwdFormRef.value?.clearValidate()
    })
  }
})

// ============== 头像上传逻辑 ==============
/** 点击头像遮罩 → 触发隐藏的文件选择框 */
const triggerSelectFile = () => {
  fileInputRef.value?.click()
}

/** 用户选完文件 → 校验 → 上传 */
const onFileSelected = async (e) => {
  const file = e.target.files[0]
  // 选完后清空input，否则下次选同一张图不会触发change
  e.target.value = ''
  if (!file) return

  // -------- 前端文件校验 --------
  // 1. 类型校验
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    ElMessage.error('只支持 JPG/PNG/GIF/WEBP 格式的图片')
    return
  }
  // 2. 大小校验（5MB）
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.error('头像文件不能超过 5MB')
    return
  }

  // -------- 本地预览（用户还没点保存就能看到效果）--------
  // createObjectURL 会创建一个临时 Blob URL，指向浏览器内存里的文件
  form.avatarPreview = URL.createObjectURL(file)

  // -------- 调用后端接口上传到 COS --------
  uploading.value = true
  uploadPercent.value = 10
  try {
    // 模拟进度动画（axios也可以用onUploadProgress拿到真实进度）
    const progressTimer = setInterval(() => {
      if (uploadPercent.value < 85) uploadPercent.value += Math.random() * 15
    }, 150)

    // 真实上传
    const cosKey = await userAPI.uploadAvatar(file)

    clearInterval(progressTimer)
    uploadPercent.value = 100

    // 保存返回的COS Key（等下点保存时提交给后端写入user表）
    form.avatar = cosKey
    avatarChanged.value = true

    ElMessage.success('头像上传成功')
  } catch (err) {
    // 上传失败，回滚预览
    form.avatarPreview = ''
    console.error('头像上传失败', err)
  } finally {
    setTimeout(() => {
      uploading.value = false
      uploadPercent.value = 0
    }, 600)
  }
}

// ============== 保存修改 ==============
// ============== 保存修改 ==============
const handleSave = async () => {
  // 1. 先校验基本信息表单
  let formValid = true
  try {
    await formRef.value?.validate()
  } catch { formValid = false }
  // 2. 再校验密码表单（如果填了密码相关字段的话）
  let pwdValid = true
  if (form.oldPassword || form.newPassword || form.confirmPassword) {
    try {
      await pwdFormRef.value?.validate()
    } catch { pwdValid = false }
  }
  if (!formValid || !pwdValid) {
    ElMessage.warning('请检查表单填写是否正确')
    return
  }

  saving.value = true
  try {
    // 组装提交数据（只提交有变动的字段）
    const submitData = {
      nickName: form.nickName,
      phone: form.phone,
      email: form.email
    }
    // 如果上传了新头像，把COS Key传过去
    if (avatarChanged.value && form.avatar) {
      submitData.avatar = form.avatar
    }
    // 如果要改密码，传旧密码+新密码
    if (form.newPassword) {
      submitData.oldPassword = form.oldPassword
      submitData.newPassword = form.newPassword
    }

    // ① 调用修改接口，写入数据库
    await userAPI.updateProfile(submitData)
    ElMessage.success('修改成功')

    // ② 用更轻量的 getProfile() 只拉基本信息（不含角色权限）
    //    好处：少查2张表，速度更快；也不会误清空 roles/permissions
    const profileData = await userAPI.getProfile()

    // ③ 用 updateUserInfo() 合并更新：只覆盖 nickName/phone/email/avatar
    //    roles 和 permissions 原封不动保留
    userStore.updateUserInfo({
      nickName: profileData.nickName,
      phone: profileData.phone,
      email: profileData.email,
      avatar: profileData.avatar   // ← 这里是后端新生成的、带签名的头像URL！
    })

    // 关闭弹窗
    visible.value = false
  } catch (err) {
    console.error('保存个人信息失败', err)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
/* ================== 弹窗整体 ================== */
.profile-dialog :deep(.el-dialog) {
  border-radius: 24px !important;
  overflow: hidden;
  box-shadow: 0 28px 70px rgba(102, 126, 234, 0.22) !important;
  background: #ffffff;
}
.profile-dialog :deep(.el-dialog__header) {
  display: none;
}
.profile-dialog :deep(.el-dialog__body) {
  padding: 0;
  position: relative;
}
.profile-dialog :deep(.el-dialog__footer) {
  padding: 0;
  border-top: none;
}

/* ================== 背景装饰 ================== */
.dialog-decoration {
  position: absolute; inset: 0;
  pointer-events: none; overflow: hidden;
  z-index: 0;
}
.deco-blob {
  position: absolute; border-radius: 50%;
  filter: blur(45px); opacity: 0.3;
}
.b1 {
  width: 280px; height: 280px;
  top: -90px; right: -70px;
  background: radial-gradient(circle, rgba(102,126,234,0.5), transparent 70%);
}
.b2 {
  width: 220px; height: 220px;
  bottom: 40px; left: -60px;
  background: radial-gradient(circle, rgba(240,147,251,0.4), transparent 70%);
}
.b3 {
  width: 160px; height: 160px;
  top: 45%; right: -40px;
  background: radial-gradient(circle, rgba(72,219,251,0.25), transparent 70%);
}

/* ================== 自定义标题栏 ================== */
.custom-header {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 28px 18px;
  background: linear-gradient(135deg, rgba(102,126,234,0.06) 0%, rgba(240,147,251,0.06) 100%);
  border-bottom: 1px solid rgba(102,126,234,0.08);
}
.header-left {
  display: flex;
  align-items: center;
  gap: 14px;
}
.header-icon-wrap {
  width: 44px; height: 44px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  box-shadow: 0 6px 16px rgba(102,126,234,0.3);
}
.header-title {
  font-size: 20px;
  font-weight: 800;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
.header-subtitle {
  font-size: 12px;
  color: #a0aec0;
  margin-top: 2px;
}
.header-close {
  width: 34px; height: 34px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #a0aec0;
  background: rgba(0,0,0,0.04);
  transition: all 0.25s;
}
.header-close:hover {
  background: rgba(245,87,108,0.12);
  color: #f5576c;
  transform: rotate(90deg);
}

/* ================== 头像卡片 ================== */
.profile-content {
  position: relative;
  z-index: 1;
  padding: 0 28px;
}
.avatar-card {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 22px 20px;
  margin: 20px 0 6px;
  border-radius: 18px;
  background: linear-gradient(135deg, rgba(102,126,234,0.04) 0%, rgba(240,147,251,0.04) 100%);
  border: 1px solid rgba(102,126,234,0.08);
  position: relative;
  overflow: hidden;
}
.avatar-glow {
  position: absolute;
  top: -30px; left: 20px;
  width: 100px; height: 100px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(102,126,234,0.15), transparent 70%);
  filter: blur(20px);
}
.avatar-upload-wrap {
  position: relative;
  flex-shrink: 0;
  cursor: pointer;
}
.avatar-ring-outer {
  position: relative;
  width: 100px; height: 100px;
  border-radius: 50%;
  padding: 3px;
  background: linear-gradient(135deg, #667eea, #f093fb, #f5576c);
  box-shadow: 0 8px 24px rgba(102,126,234,0.25);
}
.big-avatar {
  width: 100% !important;
  height: 100% !important;
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%) !important;
  color: white !important;
  font-size: 36px;
  font-weight: 700;
}
.avatar-mask {
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  background: rgba(0,0,0,0.55);
  color: white;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  opacity: 0;
  transition: all 0.35s;
  backdrop-filter: blur(3px);
}
.avatar-mask span { font-size: 11px; font-weight: 600; }
.avatar-ring-outer:hover .avatar-mask { opacity: 1; }

.camera-fab {
  position: absolute;
  bottom: 0; right: 0;
  width: 30px; height: 30px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3px solid white;
  box-shadow: 0 4px 10px rgba(102,126,234,0.35);
  transition: all 0.28s;
  z-index: 2;
}
.camera-fab:hover {
  transform: scale(1.15) rotate(8deg);
  box-shadow: 0 6px 14px rgba(102,126,234,0.45);
}

.avatar-info {
  flex: 1;
  min-width: 0;
  position: relative;
  z-index: 1;
}
.info-name {
  font-size: 19px;
  font-weight: 800;
  color: #1a202c;
  margin-bottom: 4px;
}
.info-role {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  color: #667eea;
  background: rgba(102,126,234,0.1);
  padding: 3px 12px;
  border-radius: 20px;
  margin-bottom: 8px;
}
.info-hint {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: #a0aec0;
}
.upload-progress {
  margin-top: 10px;
  width: 90%;
}

/* ================== 区块标题 ================== */
.section-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 20px 0 14px;
}
.section-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  background: #667eea;
  box-shadow: 0 0 8px rgba(102,126,234,0.4);
}
.section-dot.dot-orange {
  background: #f5576c;
  box-shadow: 0 0 8px rgba(245,87,108,0.4);
}
.section-label span {
  font-size: 14px;
  font-weight: 700;
  color: #2d3748;
  letter-spacing: 0.3px;
}
.section-optional {
  font-style: normal;
  font-size: 11px;
  color: #a0aec0;
  font-weight: 500;
  margin-left: 4px;
}

/* ================== 表单 ================== */
.profile-form {
  padding: 0;
}
.profile-form :deep(.el-form-item) {
  margin-bottom: 18px;
}
.profile-form :deep(.el-form-item__label) {
  font-weight: 600;
  font-size: 13px;
  color: #4a5568;
}
.profile-form :deep(.el-input-group__prepend) {
  background: rgba(102,126,234,0.06);
  border-color: rgba(102,126,234,0.12);
  color: #667eea;
  border-radius: 12px 0 0 12px;
  padding: 0 14px;
}
.profile-form :deep(.el-input__wrapper) {
  border-radius: 0 12px 12px 0 !important;
  box-shadow: 0 0 0 1px rgba(102,126,234,0.12) inset !important;
  transition: all 0.3s;
  background: rgba(255,255,255,0.6);
}
.profile-form :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px rgba(102,126,234,0.3) inset !important;
}
.profile-form :deep(.el-input__wrapper.is-focus) {
  box-shadow:
      0 0 0 1px #667eea inset,
      0 4px 14px rgba(102,126,234,0.12) !important;
  background: white;
}
.profile-form :deep(.el-input.is-disabled .el-input__wrapper) {
  background: rgba(0,0,0,0.03);
  border-radius: 0 12px 12px 0 !important;
}
.profile-form :deep(.el-input__count) {
  font-size: 11px;
}

/* ================== 底部按钮 ================== */
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 28px 24px;
  border-top: 1px solid rgba(102,126,234,0.06);
  background: rgba(250,250,255,0.5);
}
.cancel-btn {
  border-radius: 12px;
  padding: 10px 24px;
  font-weight: 600;
  font-size: 14px;
  color: #718096;
  background: rgba(0,0,0,0.04);
  border: none;
  transition: all 0.25s;
}
.cancel-btn:hover {
  background: rgba(0,0,0,0.08);
  color: #4a5568;
}
.save-btn {
  border-radius: 12px;
  padding: 10px 28px;
  font-weight: 700;
  font-size: 14px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  box-shadow: 0 6px 18px rgba(102,126,234,0.32);
  transition: all 0.28s;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.save-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 26px rgba(102,126,234,0.42);
}
.save-btn:active {
  transform: translateY(0);
}
.btn-icon {
  font-size: 16px;
}
</style>