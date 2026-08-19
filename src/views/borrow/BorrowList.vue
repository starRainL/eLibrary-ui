<template>
  <div class="borrow-container">

    <!-- ========== 搜索区 ========== -->
    <div class="search-section">
      <div class="search-header">
        <el-icon class="search-icon"><Tickets /></el-icon>
        <span class="search-title">借阅检索</span>
      </div>
      <el-form :model="searchForm" class="search-form" @submit.prevent>
        <div class="search-grid">
          <el-form-item label="用户名">
            <el-input
                v-model="searchForm.username"
                placeholder="请输入用户名"
                clearable
                prefix-icon="Search"
                @keyup.enter="handleSearch"
            />
          </el-form-item>
          <el-form-item label="书名">
            <el-input
                v-model="searchForm.bookTitle"
                placeholder="请输入书名"
                clearable
                prefix-icon="Reading"
                @keyup.enter="handleSearch"
            />
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="searchForm.status" placeholder="全部状态" clearable>
              <el-option
                  v-for="item in statusOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
              />
            </el-select>
          </el-form-item>
        </div>
        <div class="search-buttons">
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>搜索
          </el-button>
          <el-button @click="handleReset">
            <el-icon><Refresh /></el-icon>重置
          </el-button>
          <el-button type="success" v-permission="'borrow:borrow'" @click="openBorrowDialog">
            <el-icon><Plus /></el-icon>新增借阅
          </el-button>
        </div>
      </el-form>
    </div>

    <!-- ========== 表格区 ========== -->
    <div class="table-section">
      <div class="table-header">
        <div class="header-left">
          <span class="table-title">借阅记录</span>
          <span class="table-count">共 {{ pagination.total }} 条</span>
        </div>
      </div>

      <el-table
          :data="tableData"
          v-loading="loading"
          class="borrow-table"
          stripe
          highlight-current-row
          @row-dblclick="handleRowDblclick"
      >
        <el-table-column prop="username" label="借阅人" width="120" align="center" />
        <el-table-column prop="bookTitle" label="图书名称" min-width="180" show-overflow-tooltip />
        <el-table-column prop="categoryName" label="分类" width="120" align="center" />
        <el-table-column prop="borrowDate" label="借阅日期" width="120" align="center" />
        <el-table-column prop="dueDate" label="应还日期" width="120" align="center">
          <template #default="{ row }">
            <span :class="{ 'danger-text': isOverdue(row) }">{{ row.dueDate }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="returnDate" label="归还日期" width="120" align="center">
          <template #default="{ row }">
            <span v-if="row.returnDate">{{ row.returnDate }}</span>
            <span v-else class="text-muted">—</span>
          </template>
        </el-table-column>
        <el-table-column prop="statusText" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" effect="light">
              {{ row.statusText }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="renewCount" label="续借" width="80" align="center" />
        <el-table-column prop="fineAmount" label="罚款(元)" width="100" align="center">
          <template #default="{ row }">
            <span v-if="row.fineAmount && Number(row.fineAmount) > 0" class="fine-text">
              ¥{{ Number(row.fineAmount).toFixed(2) }}
            </span>
            <span v-else class="text-muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="审核信息" width="160" align="center">
          <template #default="{ row }">
            <span v-if="row.auditUsername">
              <div class="audit-info">{{ row.auditUsername }}</div>
              <div class="audit-time">{{ row.auditTime?.toString().slice(0,10) }}</div>
            </span>
            <span v-else-if="row.rejectReason" class="reject-text" :title="row.rejectReason">
              {{ row.rejectReason.length > 6 ? row.rejectReason.slice(0,6)+'…' : row.rejectReason }}
            </span>
            <span v-else class="text-muted">—</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="260" align="center" fixed="right">
          <template #default="{ row }">
            <!-- 状态:申请中(3) -->
            <template v-if="row.status === 3">
              <el-button
                  v-permission="'borrow:audit'"
                  type="success" size="small" plain
                  @click="handleAudit(row, true)"
              >通过</el-button>
              <el-button
                  v-permission="'borrow:audit'"
                  type="danger" size="small" plain
                  @click="handleAudit(row, false)"
              >驳回</el-button>
              <el-button
                  v-if="isSelf(row.userId)"
                  type="warning" size="small" plain
                  @click="handleCancel(row)"
              >取消</el-button>
            </template>
            <!-- 状态:借阅中(0)或逾期(2) -->
            <template v-else-if="row.status === 0 || row.status === 2">
              <el-button
                  v-permission="'borrow:return'"
                  type="primary" size="small" plain
                  @click="handleReturn(row)"
              >还书</el-button>
              <el-button
                  v-permission="'borrow:renew'"
                  type="info" size="small" plain
                  :disabled="row.status === 2"
                  @click="handleRenew(row)"
              >续借</el-button>
            </template>
            <!-- 其他状态:无可操作按钮 -->
            <span v-else class="text-muted">—</span>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
            v-model:current-page="searchForm.current"
            v-model:page-size="searchForm.size"
            :total="pagination.total"
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next, jumper"
            background
            @size-change="loadData"
            @current-change="loadData"
        />
      </div>
    </div>

    <!-- ========== 新增借阅弹窗 ========== -->
    <el-dialog
        v-model="borrowDialog.visible"
        title="新增借阅"
        width="600px"
        destroy-on-close
        @closed="handleBorrowDialogClosed"
    >
      <el-form
          ref="borrowFormRef"
          :model="borrowForm"
          :rules="borrowRules"
          label-width="90px"
      >
        <!-- 管理员代借时:选择借阅人 -->
        <el-form-item v-if="isAdmin" label="借阅人" prop="userId">
          <el-select
              v-model="borrowForm.userId"
              filterable
              remote
              reserve-keyword
              placeholder="请选择借阅用户(搜索用户名)"
              :remote-method="searchUsers"
              :loading="borrowDialog.userLoading"
              style="width:100%"
          >
            <el-option
                v-for="u in borrowDialog.userOptions"
                :key="u.id"
                :label="u.username"
                :value="u.id"
            />
          </el-select>
        </el-form-item>

        <!-- 读者自助借阅时:显示"借阅人"但不可选(修复:改 v-model 为 :model-value) -->
        <el-form-item v-else label="借阅人">
          <el-input :model-value="userStore.userInfo?.username" disabled />
        </el-form-item>

        <el-form-item label="图书" prop="bookId">
          <el-select
              v-model="borrowForm.bookId"
              filterable
              remote
              reserve-keyword
              placeholder="请选择图书(搜索书名)"
              :remote-method="searchBooks"
              :loading="borrowDialog.bookLoading"
              style="width:100%"
          >
            <el-option
                v-for="b in borrowDialog.bookOptions"
                :key="b.id"
                :label="b.title + (b.availableQuantity !== undefined ? ` (库存:${b.availableQuantity})` : '')"
                :value="b.id"
                :disabled="b.availableQuantity !== undefined && b.availableQuantity <= 0"
            />
          </el-select>
        </el-form-item>

        <!-- 借阅日期 -->
        <el-form-item label="借阅日期" prop="borrowDate">
          <el-date-picker
              v-model="borrowForm.borrowDate"
              type="date"
              placeholder="留空=今天"
              value-format="YYYY-MM-DD"
              :disabled-date="(date)=>date > new Date()"
              style="width:100%"
          />
        </el-form-item>

        <!-- 应还日期 -->
        <el-form-item label="应还日期" prop="dueDate">
          <el-date-picker
              v-model="borrowForm.dueDate"
              type="date"
              placeholder="留空=系统默认(借阅日起30天)"
              value-format="YYYY-MM-DD"
              :disabled-date="(date)=>{
                // 应还日期不能早于借阅日期
                if(borrowForm.borrowDate){
                  return date < new Date(borrowForm.borrowDate)
                }
                return false
              }"
              style="width:100%"
          />
          <div class="form-tip" v-if="!isAdmin">
            借期不能超过系统配置的最大借阅天数(默认30天),否则将进入申请审核
          </div>
        </el-form-item>

        <!-- 借阅类型(可选,留空后端自动判断) -->
        <el-form-item label="借阅类型" prop="borrowType">
          <el-select
              v-model="borrowForm.borrowType"
              placeholder="留空=后端自动判断"
              clearable
              style="width:100%"
          >
            <el-option label="读者借阅" value="READER" />
            <el-option label="管理员代借" value="LIBRARIAN" />
          </el-select>
          <div class="form-tip">
            留空时后端按当前登录人角色自动判断:管理员登录=代借,读者登录=读者借阅
          </div>
        </el-form-item>

        <el-form-item label="备注">
          <el-input
              v-model="borrowForm.remark"
              type="textarea"
              :rows="2"
              placeholder="选填"
              maxlength="200"
              show-word-limit
          />
        </el-form-item>

        <!-- 提示信息 -->
        <el-alert
            v-if="isAdmin"
            type="success"
            :closable="false"
            show-icon
            title="管理员代借不受借阅配置限制,将直接借阅成功"
            description="借阅日期/应还日期留空时后端按默认值处理(今天 / 借阅日起30天)"
        />
        <el-alert
            v-else
            type="info"
            :closable="false"
            show-icon
            title="系统将根据借阅配置自动判断:符合条件直接借阅,不符合将进入申请审核状态"
            description="直接借阅条件:借阅数量未超上限(5本) + 借期未超上限(30天)。应还日期留空时按30天计算。"
        />
      </el-form>

      <template #footer>
        <el-button @click="borrowDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="borrowDialog.submitting" @click="submitBorrow">
          确认借阅
        </el-button>
      </template>
    </el-dialog>

    <!-- ========== 驳回原因弹窗 ========== -->
    <el-dialog
        v-model="rejectDialog.visible"
        title="驳回借阅申请"
        width="480px"
        destroy-on-close
    >
      <el-form label-width="80px">
        <el-form-item label="借阅人">
          <el-input :model-value="rejectDialog.username" disabled />
        </el-form-item>
        <el-form-item label="图书">
          <el-input :model-value="rejectDialog.bookTitle" disabled />
        </el-form-item>
        <el-form-item label="驳回原因" required>
          <el-input
              v-model="rejectDialog.reason"
              type="textarea"
              :rows="3"
              placeholder="请输入驳回原因(读者可见)"
              maxlength="200"
              show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rejectDialog.visible = false">取消</el-button>
        <el-button type="danger" @click="confirmReject">确认驳回</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import {
  Tickets, Search, Refresh, Plus
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { borrowAPI } from '@/api/borrow'
import { bookAPI } from '@/api/book'
import { userAPI } from '@/api/user'
import { useUserStore } from '@/stores/user'
import { onMessage } from '@/utils/websocket'

const userStore = useUserStore()

// ==================== 基础状态 ====================
const loading = ref(false)
const tableData = ref([])
const pagination = reactive({ total: 0 })

/** 当前登录人是否管理员(ADMIN 或 LIBRARIAN) */
const isAdmin = computed(() =>
    userStore.isAdmin || userStore.roles.some(r => r.roleCode === 'LIBRARIAN')
)

/** 借阅记录是"自己"的 */
const isSelf = (userId) => userId === userStore.userInfo?.id

/** 状态下拉选项 */
const statusOptions = [
  { value: 0, label: '借阅中' },
  { value: 1, label: '已归还' },
  { value: 2, label: '逾期' },
  { value: 3, label: '申请中' },
  { value: 4, label: '已驳回' },
  { value: 5, label: '已取消' }
]

/** 搜索条件(和后端 BorrowQueryDTO 对应) */
const searchForm = reactive({
  current: 1,
  size: 10,
  username: '',
  bookTitle: '',
  status: null
})

// ==================== 表格渲染 ====================

/** 根据状态数字返回 tag 颜色 */
function statusTagType(status) {
  switch (status) {
    case 0: return 'primary'   // 借阅中:蓝
    case 1: return 'success'   // 已归还:绿
    case 2: return 'danger'    // 逾期:红
    case 3: return 'warning'   // 申请中:黄
    case 4: return 'info'      // 已驳回:灰
    case 5: return 'info'      // 已取消:灰
    default: return ''
  }
}

/** 判断是否即将逾期(用于红色高亮应还日期) */
function isOverdue(row) {
  if (row.status === 2) return true // 已经逾期
  // 借阅中:今天超过 dueDate
  if (row.status === 0 && row.dueDate) {
    return new Date(row.dueDate) < new Date(new Date().toDateString())
  }
  return false
}

// ==================== 加载数据 ====================

async function loadData() {
  loading.value = true
  try {
    const params = { ...searchForm }
    // null 不传后端
    Object.keys(params).forEach(k => {
      if (params[k] === null || params[k] === undefined || params[k] === '') delete params[k]
    })
    const res = await borrowAPI.page(params)
    tableData.value = res.records || []
    pagination.total = res.total || 0
  } catch (e) {
    // request.js 已弹错误 toast,此处不再弹
    console.error(e)
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  searchForm.current = 1
  loadData()
}

function handleReset() {
  searchForm.username = ''
  searchForm.bookTitle = ''
  searchForm.status = null
  searchForm.current = 1
  loadData()
}

// ==================== 新增借阅 ====================
const borrowFormRef = ref()
const borrowDialog = reactive({
  visible: false,
  submitting: false,
  userLoading: false,
  userOptions: [],
  bookLoading: false,
  bookOptions: []
})

// 修复:补全后端 BorrowDTO 的全部字段(userId/bookId/borrowDate/dueDate/remark/borrowType)
const borrowForm = reactive({
  userId: null,
  bookId: null,
  borrowDate: '',        // 借阅日期(留空=今天,后端处理)
  dueDate: '',           // 应还日期(留空=后端按 max_borrow_days 计算)
  remark: '',
  borrowType: ''         // 借阅类型(留空=后端按当前登录人角色自动判断)
})

const borrowRules = {
  userId: [{ required: true, message: '请选择借阅用户', trigger: 'change' }],
  bookId: [{ required: true, message: '请选择图书', trigger: 'change' }],
  // 应还日期校验:如果填了,必须晚于借阅日期
  dueDate: [{
    validator: (rule, value, callback) => {
      if (value && borrowForm.borrowDate) {
        if (new Date(value) < new Date(borrowForm.borrowDate)) {
          callback(new Error('应还日期不能早于借阅日期'))
          return
        }
      }
      callback()
    },
    trigger: 'change'
  }]
}

function openBorrowDialog() {
  // 读者自助借:userId 填自己
  if (!isAdmin.value) {
    borrowForm.userId = userStore.userInfo?.id
  } else {
    borrowForm.userId = null
  }
  borrowForm.bookId = null
  // 修复:初始化新增的日期/借阅类型字段
  // 借阅日期默认今天,应还日期留空(后端按 max_borrow_days 算)
  borrowForm.borrowDate = new Date().toISOString().slice(0, 10)
  borrowForm.dueDate = ''
  borrowForm.remark = ''
  // 借阅类型留空,后端按当前登录人角色自动判断
  borrowForm.borrowType = ''
  borrowDialog.userOptions = []
  borrowDialog.bookOptions = []
  borrowDialog.visible = true
}

function handleBorrowDialogClosed() {
  // 修复:重置全部字段
  borrowForm.userId = null
  borrowForm.bookId = null
  borrowForm.borrowDate = ''
  borrowForm.dueDate = ''
  borrowForm.remark = ''
  borrowForm.borrowType = ''
}

/** 远程搜索用户(管理员代借场景) */
async function searchUsers(keyword) {
  if (!keyword) {
    borrowDialog.userOptions = []
    return
  }
  borrowDialog.userLoading = true
  try {
    const res = await userAPI.page({ current: 1, size: 20, username: keyword })
    borrowDialog.userOptions = res.records || []
  } catch (e) { /* request.js 已弹错误 */ }
  finally { borrowDialog.userLoading = false }
}

/** 远程搜索图书 */
async function searchBooks(keyword) {
  if (!keyword) {
    borrowDialog.bookOptions = []
    return
  }
  borrowDialog.bookLoading = true
  try {
    const res = await bookAPI.page({ current: 1, size: 20, title: keyword })
    borrowDialog.bookOptions = res.records || []
  } catch (e) { /* 忽略 */ }
  finally { borrowDialog.bookLoading = false }
}

async function submitBorrow() {
  try {
    await borrowFormRef.value.validate()
  } catch { return }

  borrowDialog.submitting = true
  try {
    // 修复:组装提交数据,过滤掉空值,让后端走默认逻辑
    const payload = { ...borrowForm }
    // 空字符串的日期/借阅类型/备注不传,让后端用默认值
    if (!payload.borrowDate) delete payload.borrowDate
    if (!payload.dueDate) delete payload.dueDate
    if (!payload.borrowType) delete payload.borrowType
    if (!payload.remark) delete payload.remark

    await borrowAPI.borrow(payload)
    ElMessage.success('借阅成功')
    borrowDialog.visible = false
    loadData()
  } catch (e) { /* request.js 已弹错误 */ }
  finally { borrowDialog.submitting = false }
}

// ==================== 审核申请 ====================
const rejectDialog = reactive({
  visible: false,
  id: null,
  username: '',
  bookTitle: '',
  reason: ''
})

async function handleAudit(row, passed) {
  if (passed) {
    try {
      await ElMessageBox.confirm(
          `确认通过「${row.username}」借阅《${row.bookTitle}》的申请?`,
          '审核通过',
          { type: 'success' }
      )
      await borrowAPI.audit({ id: row.id, passed: true })
      ElMessage.success('审核通过')
      loadData()
    } catch { /* 取消确认或请求失败 */ }
  } else {
    // 驳回:弹原因输入
    rejectDialog.id = row.id
    rejectDialog.username = row.username
    rejectDialog.bookTitle = row.bookTitle
    rejectDialog.reason = ''
    rejectDialog.visible = true
  }
}

async function confirmReject() {
  if (!rejectDialog.reason.trim()) {
    ElMessage.warning('请输入驳回原因')
    return
  }
  try {
    await borrowAPI.audit({
      id: rejectDialog.id,
      passed: false,
      rejectReason: rejectDialog.reason.trim()
    })
    ElMessage.success('已驳回申请')
    rejectDialog.visible = false
    loadData()
  } catch (e) { /* 忽略 */ }
}

// ==================== 取消/还书/续借 ====================
async function handleCancel(row) {
  try {
    await ElMessageBox.confirm(`确认取消《${row.bookTitle}》的借阅申请?`, '取消申请', { type: 'warning' })
    await borrowAPI.cancel(row.id)
    ElMessage.success('已取消')
    loadData()
  } catch { /* 取消确认 */ }
}

async function handleReturn(row) {
  try {
    await ElMessageBox.confirm(
        `确认归还「${row.username}」借阅的《${row.bookTitle}》?`,
        '归还确认',
        { type: 'success' }
    )
    await borrowAPI.returnBook(row.id)
    ElMessage.success('归还成功')
    loadData()
  } catch { /* 取消确认 */ }
}

async function handleRenew(row) {
  try {
    await ElMessageBox.confirm(`确认续借《${row.bookTitle}》?`, '续借确认', { type: 'info' })
    await borrowAPI.renew(row.id)
    ElMessage.success('续借成功')
    loadData()
  } catch { /* 取消确认 */ }
}

function handleRowDblclick(row) {
  // 双击查看详情(后续扩展)
  console.log('双击', row)
}

// ==================== WebSocket 监听实时刷新 ====================
let unregisterWs = null

onMounted(() => {
  loadData()
  // 收到相关 WS 消息自动刷新列表
  unregisterWs = onMessage(msg => {
    const refreshTypes = [
      'BORROW_APPLY',   // 新申请(管理员视角刷新)
      'AUDIT_PASS',     // 审核通过(读者视角刷新)
      'AUDIT_REJECT',   // 审核驳回
      'RETURN',         // 归还
      'OVERDUE'         // 逾期状态变化
    ]
    if (refreshTypes.includes(msg.type)) {
      loadData()
    }
  })
})

onUnmounted(() => {
  if (unregisterWs) unregisterWs()
})
</script>

<style scoped>
.borrow-container { padding: 0; }

/* ---- 搜索区渐变 ---- */
.search-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 8px 32px rgba(102, 126, 234, 0.25);
}
.search-header { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; }
.search-icon { font-size: 20px; color: white; }
.search-title { font-size: 18px; font-weight: 600; color: white; }

.search-form {
  background: rgba(255,255,255,0.96);
  border-radius: 12px;
  padding: 20px;
}
.search-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}
.search-grid :deep(.el-form-item) { margin-bottom: 0; }

.search-buttons {
  display: flex;
  justify-content: center;
  gap: 12px;
  padding-top: 8px;
  border-top: 1px solid #ebeef5;
}

/* ---- 表格区卡片 ---- */
.table-section {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.06);
}
.table-header {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid #ebeef5;
}
.header-left { display: flex; align-items: center; gap: 12px; }
.table-title { font-size: 18px; font-weight: 600; color: #303133; }
.table-count { font-size: 13px; color: #909399; background: #f4f4f5; padding: 4px 12px; border-radius: 12px; }

.borrow-table :deep(.el-table__header-wrapper th) {
  background: linear-gradient(180deg, #f8f9fa 0%, #f0f2f5 100%) !important;
  color: #303133; font-weight: 600;
}
.borrow-table :deep(.el-table__row:hover > td) {
  background: rgba(102,126,234,0.08) !important;
}

/* ---- 辅助样式 ---- */
.text-muted { color: #c0c4cc; font-size: 13px; }
.fine-text { color: #f56c6c; font-weight: 600; }
.danger-text { color: #f56c6c; font-weight: 500; }
.reject-text { color: #e6a23c; font-size: 12px; cursor: help; }
.audit-info { font-size: 13px; color: #606266; font-weight: 500; }
.audit-time { font-size: 11px; color: #909399; margin-top: 2px; }

.pagination-wrapper { margin-top: 20px; display: flex; justify-content: flex-end; }

/* ---- 表单提示文字(新增) ---- */
.form-tip {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
  margin-top: 4px;
}

@media (max-width: 1200px) { .search-grid { grid-template-columns: 1fr; } }
</style>