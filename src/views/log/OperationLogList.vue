<template>
  <div class="log-container">
    <!-- 搜索区域 -->
    <div class="search-section">
      <div class="search-header">
        <el-icon class="search-icon"><Document /></el-icon>
        <span class="search-title">操作日志检索</span>
      </div>

      <el-form :model="searchForm" class="search-form">
        <div class="search-grid">
          <!-- 操作人用户名 -->
          <el-form-item label="操作人">
            <el-input
                v-model="searchForm.username"
                placeholder="请输入用户名"
                clearable
                prefix-icon="User"
            />
          </el-form-item>

          <!-- 角色 -->
          <el-form-item label="角色">
            <el-select
                v-model="searchForm.userRole"
                placeholder="全部角色"
                clearable
                style="width: 100%"
            >
              <el-option label="管理员" value="ADMIN" />
              <el-option label="图书管理员" value="LIBRARIAN" />
              <el-option label="读者" value="READER" />
            </el-select>
          </el-form-item>

          <!-- 操作描述 -->
          <el-form-item label="操作">
            <el-input
                v-model="searchForm.operation"
                placeholder="请输入操作描述"
                clearable
                prefix-icon="Edit"
            />
          </el-form-item>

          <!-- 执行状态 -->
          <el-form-item label="状态">
            <el-select
                v-model="searchForm.status"
                placeholder="全部状态"
                clearable
                style="width: 100%"
            >
              <el-option label="成功" :value="1" />
              <el-option label="失败" :value="0" />
            </el-select>
          </el-form-item>
        </div>

        <!-- 搜索/重置按钮 -->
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
          <span class="table-title">操作日志列表</span>
          <span class="table-count">共 {{ pagination.total }} 条记录</span>
        </div>

        <div class="header-right">
          <!-- 批量删除按钮（选中后才可用） -->
          <el-button
              type="danger"
              class="btn-batch"
              :disabled="selectedIds.length === 0"
              @click="handleBatchDelete"
          >
            <el-icon><Delete /></el-icon>
            批量删除 <span v-if="selectedIds.length">({{ selectedIds.length }})</span>
          </el-button>

          <!-- 清空日志按钮 -->
          <el-button type="danger" plain class="btn-clear" @click="handleClear">
            <el-icon><DeleteFilled /></el-icon>
            清空全部
          </el-button>
        </div>
      </div>

      <!-- 日志表格 -->
      <el-table
          :data="tableData"
          v-loading="loading"
          class="log-table"
          @selection-change="handleSelectionChange"
      >
        <!-- 多选列 -->
        <el-table-column type="selection" width="50" align="center" />

        <!-- 编号 -->
        <el-table-column type="index" label="编号" width="60" align="center">
          <template #default="{ $index }">
            <span class="row-index">
              {{ (pagination.current - 1) * pagination.size + $index + 1 }}
            </span>
          </template>
        </el-table-column>

        <!-- 操作人 -->
        <el-table-column prop="username" label="操作人" width="120">
          <template #default="{ row }">
            <div class="user-cell">
              <el-avatar :size="28" class="user-avatar">
                {{ (row.username || 'U').charAt(0).toUpperCase() }}
              </el-avatar>
              <span class="user-name">{{ row.username || '匿名' }}</span>
            </div>
          </template>
        </el-table-column>

        <!-- 角色 -->
        <el-table-column prop="userRole" label="角色" width="130" align="center">
          <template #default="{ row }">
            <el-tag
                v-if="row.userRole"
                :type="getRoleTagType(row.userRole)"
                effect="light"
                class="role-tag"
            >
              {{ getRoleName(row.userRole) }}
            </el-tag>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>

        <!-- 操作描述 -->
        <el-table-column prop="operation" label="操作描述" min-width="140">
          <template #default="{ row }">
            <el-tag effect="plain" class="operation-tag">
              {{ row.operation }}
            </el-tag>
          </template>
        </el-table-column>

        <!-- 请求方法 -->
        <el-table-column prop="method" label="请求方法" min-width="160">
          <template #default="{ row }">
            <span class="method-text">{{ row.method || '-' }}</span>
          </template>
        </el-table-column>

        <!-- IP地址 -->
        <el-table-column prop="ip" label="IP地址" width="140" align="center">
          <template #default="{ row }">
            <span class="ip-text">{{ row.ip || '-' }}</span>
          </template>
        </el-table-column>

        <!-- 执行状态 -->
        <el-table-column prop="status" label="状态" width="80" align="center">
          <template #default="{ row }">
            <span :class="['status-badge', row.status === 1 ? 'status-success' : 'status-fail']">
              {{ row.status === 1 ? '成功' : '失败' }}
            </span>
          </template>
        </el-table-column>

        <!-- 执行耗时 -->
        <el-table-column prop="duration" label="耗时" width="100" align="center">
          <template #default="{ row }">
            <span class="duration-text">{{ row.duration }}ms</span>
          </template>
        </el-table-column>

        <!-- 操作时间 -->
        <el-table-column prop="createTime" label="操作时间" width="170" align="center">
          <template #default="{ row }">
            <div class="time-cell">
              <el-icon><Clock /></el-icon>
              <span>{{ row.createTime || '-' }}</span>
            </div>
          </template>
        </el-table-column>

        <!-- 操作列 -->
        <el-table-column label="操作" width="140" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleDetail(row)">
              <el-icon><View /></el-icon>
              详情
            </el-button>
            <el-button type="danger" link @click="handleDelete(row)">
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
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

    <!-- 详情对话框 -->
    <el-dialog
        v-model="detailVisible"
        title="日志详情"
        width="600px"
        class="detail-dialog"
    >
      <div v-if="currentLog" class="detail-content">
        <!-- 基本信息 -->
        <div class="detail-section">
          <div class="section-title">基本信息</div>
          <div class="detail-grid">
            <div class="detail-item">
              <span class="detail-label">操作人：</span>
              <span class="detail-value">{{ currentLog.username || '匿名' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">角色：</span>
              <span class="detail-value">{{ getRoleName(currentLog.userRole) || '-' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">操作描述：</span>
              <span class="detail-value">{{ currentLog.operation }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">执行状态：</span>
              <span :class="['detail-value', currentLog.status === 1 ? 'text-success' : 'text-danger']">
                {{ currentLog.status === 1 ? '成功' : '失败' }}
              </span>
            </div>
            <div class="detail-item">
              <span class="detail-label">执行耗时：</span>
              <span class="detail-value">{{ currentLog.duration }}ms</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">IP地址：</span>
              <span class="detail-value">{{ currentLog.ip || '-' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">操作时间：</span>
              <span class="detail-value">{{ currentLog.createTime }}</span>
            </div>
          </div>
        </div>

        <!-- 请求信息 -->
        <div class="detail-section">
          <div class="section-title">请求信息</div>
          <div class="detail-item-full">
            <span class="detail-label">请求方法：</span>
            <code class="detail-code">{{ currentLog.method || '-' }}</code>
          </div>
          <div class="detail-item-full">
            <span class="detail-label">请求参数：</span>
            <pre class="detail-params">{{ formatParams(currentLog.params) }}</pre>
          </div>
        </div>

        <!-- 错误信息（失败时显示） -->
        <div v-if="currentLog.status === 0 && currentLog.errorMsg" class="detail-section error-section">
          <div class="section-title text-danger">错误信息</div>
          <pre class="detail-error">{{ currentLog.errorMsg }}</pre>
        </div>
      </div>

      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Document, Search, Refresh, Delete, DeleteFilled, Clock, View
} from '@element-plus/icons-vue'
import { logAPI } from '@/api/log.js'

// ===================== 数据定义 =====================

const loading = ref(false)

// 搜索表单
const searchForm = reactive({
  username: '',
  userRole: '',
  operation: '',
  status: null
})

// 分页信息
const pagination = reactive({
  current: 1,
  size: 10,
  total: 0
})

// 表格数据
const tableData = ref([])

// 多选选中的ID列表
const selectedIds = ref([])

// 详情对话框
const detailVisible = ref(false)
const currentLog = ref(null)

// ===================== 工具方法 =====================

/**
 * 角色编码 → 中文名
 */
const getRoleName = (code) => {
  if (!code) return '-'
  const map = { ADMIN: '管理员', LIBRARIAN: '图书管理员', READER: '读者' }
  return code.split(',').map(c => map[c] || c).join('、')
}

/**
 * 角色编码 → Tag颜色
 */
const getRoleTagType = (code) => {
  if (!code) return 'info'
  if (code.includes('ADMIN')) return 'danger'
  if (code.includes('LIBRARIAN')) return 'warning'
  if (code.includes('READER')) return 'success'
  return 'info'
}

/**
 * 格式化 JSON 参数
 */
const formatParams = (params) => {
  if (!params) return '{}'
  try {
    return JSON.stringify(JSON.parse(params), null, 2)
  } catch {
    return params
  }
}

// ===================== 数据加载 =====================

/**
 * 加载日志列表
 */
const loadData = async () => {
  loading.value = true
  try {
    const params = {
      current: pagination.current,
      size: pagination.size,
      ...searchForm
    }
    const data = await logAPI.page(params)
    tableData.value = data.records || []
    pagination.total = data.total || 0
  } catch (error) {
    console.error('加载日志失败', error)
  } finally {
    loading.value = false
  }
}

// ===================== 事件处理 =====================

/**
 * 搜索
 */
const handleSearch = () => {
  pagination.current = 1
  loadData()
}

/**
 * 重置搜索条件
 */
const handleReset = () => {
  searchForm.username = ''
  searchForm.userRole = ''
  searchForm.operation = ''
  searchForm.status = null
  handleSearch()
}

/**
 * 多选变化
 */
const handleSelectionChange = (rows) => {
  selectedIds.value = rows.map(row => row.id)
}

/**
 * 查看详情
 */
const handleDetail = (row) => {
  currentLog.value = row
  detailVisible.value = true
}

/**
 * 删除单条日志
 */
const handleDelete = (row) => {
  ElMessageBox.confirm(
      `确定要删除这条日志吗？（操作人：${row.username}，操作：${row.operation}）`,
      '删除确认',
      { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' }
  ).then(async () => {
    try {
      await logAPI.removeById(row.id)
      ElMessage.success('删除成功')
      loadData()
    } catch (error) {
      console.error('删除失败', error)
    }
  }).catch(() => {})
}

/**
 * 批量删除
 */
const handleBatchDelete = () => {
  ElMessageBox.confirm(
      `确定要删除选中的 ${selectedIds.value.length} 条日志吗？`,
      '批量删除确认',
      { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' }
  ).then(async () => {
    try {
      await logAPI.removeByIdList(selectedIds.value)
      ElMessage.success('批量删除成功')
      selectedIds.value = []
      loadData()
    } catch (error) {
      console.error('批量删除失败', error)
    }
  }).catch(() => {})
}

/**
 * 清空所有日志
 */
const handleClear = () => {
  ElMessageBox.confirm(
      '确定要清空所有日志吗？此操作不可恢复！',
      '警告',
      { confirmButtonText: '确定清空', cancelButtonText: '取消', type: 'warning' }
  ).then(async () => {
    try {
      await logAPI.clear()
      ElMessage.success('清空成功')
      loadData()
    } catch (error) {
      console.error('清空失败', error)
    }
  }).catch(() => {})
}

// ===================== 生命周期 =====================
onMounted(() => {
  loadData()
})
</script>

<style scoped>
.log-container {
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

.header-right {
  display: flex;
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

.btn-batch {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  border: none;
  padding: 10px 20px;
  font-weight: 500;
}

.btn-clear {
  padding: 10px 20px;
  font-weight: 500;
}

/* ========== 表格样式 ========== */
.log-table {
  border-radius: 8px;
  overflow: hidden;
}

.log-table :deep(.el-table__header-wrapper th) {
  background: linear-gradient(180deg, #f8f9fa 0%, #f0f2f5 100%) !important;
  color: #303133;
  font-weight: 600;
  font-size: 14px;
  border-bottom: none;
  padding: 14px 0;
}

.log-table :deep(.el-table__row) {
  transition: all 0.3s ease;
}

.log-table :deep(.el-table__row:hover > td) {
  background: rgba(102, 126, 234, 0.1) !important;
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

/* 用户单元格 */
.user-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-avatar {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 12px;
  font-weight: 600;
}

.user-name {
  font-weight: 500;
  color: #303133;
}

/* 角色标签 */
.role-tag {
  font-weight: 500;
}

.text-muted {
  color: #c0c4cc;
}

/* 操作标签 */
.operation-tag {
  border-color: #667eea;
  color: #667eea;
  background: rgba(102, 126, 234, 0.08);
}

.method-text {
  font-family: 'Courier New', monospace;
  font-size: 12px;
  color: #606266;
}

.ip-text {
  font-size: 13px;
  color: #606266;
  font-family: 'Courier New', monospace;
}

/* 状态徽章 */
.status-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.status-success {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  color: white;
}

.status-fail {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.duration-text {
  font-size: 13px;
  color: #606266;
}

.time-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #909399;
  font-size: 13px;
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

/* ========== 详情对话框 ========== */
.detail-dialog :deep(.el-dialog) {
  border-radius: 16px;
}

.detail-dialog :deep(.el-dialog__header) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 16px 20px;
  margin: 0;
  border-radius: 16px 16px 0 0;
}

.detail-dialog :deep(.el-dialog__title) {
  color: white;
  font-weight: 600;
}

.detail-dialog :deep(.el-dialog__headerbtn .el-dialog__close) {
  color: white;
}

.detail-content {
  padding: 0 20px;
}

.detail-section {
  margin-bottom: 20px;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
  padding-left: 10px;
  border-left: 3px solid #667eea;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.detail-item-full {
  margin-bottom: 12px;
}

.detail-label {
  font-size: 13px;
  color: #909399;
  min-width: 70px;
}

.detail-value {
  font-size: 13px;
  color: #303133;
  font-weight: 500;
}

.detail-code {
  display: block;
  background: #f5f7fa;
  padding: 8px 12px;
  border-radius: 6px;
  font-family: 'Courier New', monospace;
  font-size: 12px;
  color: #606266;
  margin-top: 4px;
}

.detail-params {
  background: #f5f7fa;
  padding: 12px;
  border-radius: 8px;
  font-family: 'Courier New', monospace;
  font-size: 12px;
  color: #303133;
  max-height: 200px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-all;
  margin: 0;
}

.error-section .section-title {
  border-left-color: #f5576c;
}

.detail-error {
  background: rgba(245, 87, 108, 0.1);
  padding: 12px;
  border-radius: 8px;
  color: #f5576c;
  font-size: 12px;
  max-height: 150px;
  overflow-y: auto;
  margin: 0;
}

.text-success {
  color: #11998e !important;
}

.text-danger {
  color: #f5576c !important;
}

/* ========== 响应式 ========== */
@media (max-width: 1200px) {
  .search-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .search-grid {
    grid-template-columns: 1fr;
  }

  .detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>