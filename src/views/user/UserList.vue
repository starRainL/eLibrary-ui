<!-- src/views/user/UserList.vue -->
<template>
  <div class="user-container">
    <!-- 搜索区域 -->
    <div class="search-section">
      <div class="search-header">
        <el-icon class="search-icon"><UserFilled /></el-icon>
        <span class="search-title">用户检索</span>
      </div>
      <el-form :model="searchForm" class="search-form">
        <div class="search-grid">
          <el-form-item label="用户名">
            <el-input
                v-model="searchForm.username"
                placeholder="请输入用户名"
                clearable
                prefix-icon="User"
            />
          </el-form-item>

          <el-form-item label="昵称">
            <el-input
                v-model="searchForm.nickName"
                placeholder="请输入真实姓名"
                clearable
                prefix-icon="User"
            />
          </el-form-item>

          <el-form-item label="手机号">
            <el-input
                v-model="searchForm.phone"
                placeholder="请输入手机号"
                clearable
                prefix-icon="Phone"
            />
          </el-form-item>

          <el-form-item label="状态">
            <el-select
                v-model="searchForm.status"
                placeholder="全部状态"
                clearable
                style="width: 100%"
            >
              <el-option label="启用" :value="1" />
              <el-option label="禁用" :value="0" />
            </el-select>
          </el-form-item>
        </div>

        <div class="search-buttons">
          <el-button type="primary" class="btn-search" @click="handleSearch">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button class="btn-reset" @click="handleReset">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
        </div>
      </el-form>
    </div>

    <!-- 表格区域 -->
    <div class="table-section">
      <div class="table-header">
        <div class="header-left">
          <span class="table-title">用户列表</span>
          <span class="table-count">共 {{ pagination.total }} 位用户</span>
        </div>
        <el-button type="primary" class="btn-add" v-permission="'user:add'" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          新增用户
        </el-button>
      </div>

      <el-table
          :data="tableData"
          v-loading="loading"
          class="user-table"
      >
        <el-table-column type="index" label="编号" width="60" align="center">
          <template #default="{ $index }">
            <span class="row-index">
              {{ (pagination.current - 1) * pagination.size + $index + 1 }}
            </span>
          </template>
        </el-table-column>

        <el-table-column prop="username" label="用户名" min-width="120">
          <template #default="{ row }">
            <div class="user-cell">
              <el-avatar :size="32" :src="row.avatar || defaultAvatar" />
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="nickName" label="昵称" min-width="100" />

        <el-table-column prop="roles" label="角色" min-width="100">
          <template #default="{ row }">
            <div class="roles-wrapper">
              <el-tag
                  v-for="role in row.roles"
                  :key="role.id"
                  class="role-tag"
                  effect="plain"
                  size="small"
              >
                {{ role.roleName }}
              </el-tag>
              <span v-if="!row.roles || row.roles.length === 0" class="no-role">无角色</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="phone" label="手机号" width="120" />

        <el-table-column prop="email" label="邮箱" min-width="140" />

        <el-table-column prop="status" label="状态" width="80" align="center">
          <template #default="{ row }">
            <span :class="['status-badge', row.status === 1 ? 'status-active' : 'status-inactive']">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </span>
          </template>
        </el-table-column>

        <el-table-column prop="createTime" label="创建时间" width="180" align="center">
          <template #default="{ row }">
            <div class="time-cell">
              <el-icon><Clock /></el-icon>
              <span>{{ row.createTime || '—' }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="200" align="center" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <button class="action-btn edit" v-permission="'user:edit'" @click="handleEdit(row)">
                <el-icon><Edit /></el-icon>
                编辑
              </button>
              <button
                  class="action-btn delete"
                  v-permission="'user:delete'"
                  :disabled="isCurrentUser(row.id)"
                  @click="handleDelete(row)"
              >
                <el-icon><Delete /></el-icon>
                删除
              </button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper">
        <el-pagination
            v-model:current-page="pagination.current"
            v-model:page-size="pagination.size"
            :total="pagination.total"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            background
            @size-change="loadData"
            @current-change="loadData"
        />
      </div>
    </div>

    <!-- 新增/编辑对话框 -->
    <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="520px"
        :close-on-click-modal="false"
        class="user-dialog"
    >
      <div class="dialog-content">
        <el-form ref="formRef" :model="formData" :rules="formRules" label-width="90px" class="user-form">
          <el-form-item label="用户名" prop="username">
            <el-input v-model="formData.username" placeholder="请输入用户名" maxlength="20" show-word-limit />
          </el-form-item>

          <el-form-item :label="isEdit ? '密码' : '密码'" prop="password">
            <el-input
                v-model="formData.password"
                :placeholder="isEdit ? '留空表示不修改密码' : '请输入密码'"
                type="password"
                show-password
                maxlength="50"
            />
          </el-form-item>

          <el-form-item label="真实姓名">
            <el-input v-model="formData.nickName" placeholder="请输入昵称" maxlength="50" />
          </el-form-item>

          <el-form-item label="角色" prop="roleIds">
            <el-select
                v-model="formData.roleIds"
                multiple
                collapse-tags
                collapse-tags-tooltip
                placeholder="请选择角色"
                style="width: 100%"
            >
              <el-option
                  v-for="role in roleList"
                  :key="role.id"
                  :label="role.roleName"
                  :value="role.id"
              />
            </el-select>
          </el-form-item>

          <el-form-item label="手机号">
            <el-input v-model="formData.phone" placeholder="请输入手机号" maxlength="11" />
          </el-form-item>

          <el-form-item label="邮箱">
            <el-input v-model="formData.email" placeholder="请输入邮箱" maxlength="100" />
          </el-form-item>

          <el-form-item label="状态" prop="status">
            <el-radio-group v-model="formData.status">
              <el-radio :value="1">启用</el-radio>
              <el-radio :value="0">禁用</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button class="btn-cancel" @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" class="btn-submit" :loading="submitLoading" @click="handleSubmit">
            <el-icon><Check /></el-icon>
            确定保存
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Plus, Search, Refresh, Edit, Delete, Check,
  UserFilled, User, Phone, Clock
} from '@element-plus/icons-vue'
import { userAPI } from '@/api/user.js'
import { useUserStore } from '@/stores/user.js'
import {roleAPI} from "@/api/role.js";

const userStore = useUserStore()

// 默认头像
const defaultAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'

// ===================== 数据定义 =====================

const loading = ref(false)
const submitLoading = ref(false)

const searchForm = reactive({
  username: '',
  nickName: '',
  phone: '',
  status: null
})

const pagination = reactive({
  current: 1,
  size: 10,
  total: 0
})

const tableData = ref([])
const roleList = ref([])

const dialogVisible = ref(false)
const dialogTitle = computed(() => (formData.id ? '编辑用户' : '新增用户'))
const isEdit = computed(() => !!formData.id)
const formRef = ref()

const formData = reactive({
  id: null,
  username: '',
  password: '',
  nickName: '',
  phone: '',
  email: '',
  status: 1,
  roleIds: []
})

// 新（computed，随 isEdit 自动变化）
const formRules = computed(() => ({
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度3-20个字符', trigger: 'blur' }
  ],
  password: [
    { required: !isEdit.value, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 50, message: '密码长度6-50个字符', trigger: 'blur' }
  ],
  roleIds: [
    { type: 'array', required: true, message: '请至少选择一个角色', trigger: 'change' }
  ],
  status: [
    { required: true, message: '请选择状态', trigger: 'change' }
  ]
}))

// ===================== 方法 =====================

/**
 * 判断是否当前登录用户
 */
const isCurrentUser = (userId) => {
  return userStore.userInfo && userStore.userInfo.id === userId
}

/**
 * 加载角色列表
 */
const loadRoleList = async () => {
  try {
    const data = await roleAPI.list()
    roleList.value = data || []
  } catch (error) {
    console.error('加载角色失败', error)
  }
}

/**
 * 加载用户列表
 */
const loadData = async () => {
  loading.value = true
  try {
    const params = {
      current: pagination.current,
      size: pagination.size,
      ...searchForm
    }
    const data = await userAPI.page(params)
    tableData.value = data.records || []
    pagination.total = data.total || 0
  } catch (error) {
    console.error('加载用户列表失败', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.current = 1
  loadData()
}

const handleReset = () => {
  searchForm.username = ''
  searchForm.nickName = ''
  searchForm.phone = ''
  searchForm.status = null
  handleSearch()
}

const resetForm = () => {
  formData.id = null
  formData.username = ''
  formData.password = ''
  formData.nickName = ''
  formData.phone = ''
  formData.email = ''
  formData.status = 1
  formData.roleIds = []
}

const handleAdd = () => {
  resetForm()
  dialogVisible.value = true
}

const handleEdit = async (row) => {
  resetForm()
  try {
    // 调详情接口获取完整数据（含 roleIds）
    const data = await userAPI.getById(row.id)
    formData.id = data.id
    formData.username = data.username
    formData.nickName = data.nickName
    formData.phone = data.phone
    formData.email = data.email
    formData.status = data.status
    formData.password=null
    // 从 roles 中提取 roleIds
    formData.roleIds = (data.roles || []).map(r => r.id)
    dialogVisible.value = true
  } catch (error) {
    console.error('加载用户详情失败', error)
  }
}

const handleDelete = (row) => {
  if (isCurrentUser(row.id)) {
    ElMessage.warning('不能删除当前登录用户')
    return
  }
  ElMessageBox.confirm(`确定要删除用户"${row.username}"吗？`, '提示', {
    type: 'warning',
    confirmButtonText: '确定',
    cancelButtonText: '取消'
  }).then(async () => {
    try {
      await userAPI.remove(row.id)
      ElMessage.success('删除成功')
      loadData()
    } catch (error) {
      console.error('删除失败', error)
    }
  }).catch(() => {})
}

const handleSubmit = () => {
  formRef.value.validate(async (valid) => {
    if (!valid) return
    submitLoading.value = true
    try {
      if (formData.id) {
        await userAPI.update(formData)
        ElMessage.success('更新成功')
      } else {
        await userAPI.save(formData)
        ElMessage.success('新增成功')
      }
      dialogVisible.value = false
      loadData()
    } catch (error) {
      console.error('提交失败', error)
    } finally {
      submitLoading.value = false
    }
  })
}

// ===================== 生命周期 =====================
onMounted(async () => {
  await loadRoleList()
  loadData()
})
</script>

<style scoped>
.user-container {
  padding: 0;
  background: transparent;
}

/* ========== 搜索区域 ========== */
.search-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 8px 32px rgba(102, 126, 234, 0.3);
  transition: all 0.3s ease;
}

.search-section:hover{
  box-shadow:0 8px 20px rgba(102,126,234,0.5);
  transform:scale(1.005);
}

.search-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}

.search-icon {
  font-size: 20px;
  color: white;
}

.search-title {
  font-size: 18px;
  font-weight: 600;
  color: white;
}

.search-form {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  padding: 20px;
}

.search-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}

.search-grid :deep(.el-form-item) {
  margin-bottom: 0;
}

.search-grid :deep(.el-form-item__label) {
  font-weight: 500;
  color: #303133;
}

.search-buttons {
  display: flex;
  justify-content: center;
  gap: 12px;
  padding-top: 8px;
  border-top: 1px solid #ebeef5;
}

.btn-search {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  padding: 10px 32px;
  font-weight: 500;
}

.btn-search:hover {
  background: linear-gradient(135deg, #5a6fd6 0%, #6a4190 100%);
}

.btn-reset {
  padding: 10px 32px;
  font-weight: 500;
}

/* ========== 表格区域 ========== */
.table-section {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid #ebeef5;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.table-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.table-count {
  font-size: 13px;
  color: #909399;
  background: #f4f4f5;
  padding: 4px 12px;
  border-radius: 12px;
}

.btn-add {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  border: none;
  padding: 10px 24px;
  font-weight: 500;
  border-radius: 8px;
}

.btn-add:hover {
  background: linear-gradient(135deg, #0f8a80 0%, #32d96e 100%);
}

/* ========== 表格样式 ========== */
.user-table {
  border-radius: 8px;
  overflow: hidden;
}

.user-table :deep(.el-table__header-wrapper th) {
  background: linear-gradient(180deg, #f8f9fa 0%, #f0f2f5 100%) !important;
  color: #303133;
  font-weight: 600;
  font-size: 14px;
  border-bottom: none;
  padding: 14px 0;
}

.user-table :deep(.el-table__row) {
  transition: all 0.3s ease;
}

.user-table :deep(.el-table__row:hover > td) {
  background: rgba(102, 126, 234, 0.1) !important;
  transform:translate(-6px,-1px)!important;
}

.row-index {
  display: inline-block;
  width: 28px;
  height: 28px;
  line-height: 28px;
  text-align: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 600;
}

/* 用户信息单元格 */
.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 6px;
}

.user-name {
  font-weight: 500;
  color: #303133;
}

.self-badge {
  display: inline-block;
  padding: 2px 8px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 600;
}

/* 角色标签 */
.roles-wrapper {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.role-tag {
  border-color: #667eea;
  color: #667eea;
  background: rgba(102, 126, 234, 0.08);
}

.no-role {
  color: #c0c4cc;
  font-size: 13px;
}

/* 状态徽章 */
.status-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.status-active {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  color: white;
}

.status-inactive {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

/* 时间 */
.time-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #909399;
  font-size: 13px;
}

/* ========== 操作按钮 ========== */
.action-buttons {
  display: flex;
  gap: 8px;
  justify-content: center;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 12px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.action-btn.edit {
  background: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.action-btn.edit:hover {
  background: #667eea;
  color: white;
}

.action-btn.delete {
  background: rgba(245, 87, 108, 0.1);
  color: #f5576c;
}

.action-btn.delete:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.action-btn.delete:hover:not(:disabled) {
  background: #f5576c;
  color: white;
}

/* ========== 分页 ========== */
.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #ebeef5;
}

.pagination-wrapper :deep(.el-pagination.is-background .el-pager li:not(.is-disabled).is-active) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

/* ========== 对话框 ========== */
.user-dialog :deep(.el-dialog) {
  border-radius: 16px;
  overflow: hidden;
}

.user-dialog :deep(.el-dialog__header) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 16px 20px;
  margin: 0;
}

.user-dialog :deep(.el-dialog__title) {
  color: white;
  font-weight: 600;
}

.user-dialog :deep(.el-dialog__headerbtn .el-dialog__close) {
  color: white;
}

.dialog-content {
  padding: 24px 20px 0;
}

.user-form :deep(.el-form-item__label) {
  font-weight: 500;
  color: #303133;
}

.user-form :deep(.el-input__wrapper),
.user-form :deep(.el-select .el-input__wrapper),
.user-form :deep(.el-radio-group) {
  border-radius: 8px;
}

.user-form :deep(.el-input__wrapper:focus-within),
.user-form :deep(.el-select .el-input__wrapper:focus-within) {
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 20px;
  background: #fafafa;
}

.btn-cancel {
  padding: 10px 24px;
}

.btn-submit {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  padding: 10px 24px;
  font-weight: 500;
}

.btn-submit:hover {
  background: linear-gradient(135deg, #5a6fd6 0%, #6a4190 100%);
}

/* ========== 响应式布局 ========== */
@media (max-width: 1200px) {
  .search-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .search-grid {
    grid-template-columns: 1fr;
  }
}
</style>