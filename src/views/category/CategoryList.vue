<!-- src/views/category/CategoryList.vue -->
<template>
  <div class="category-container">
    <!-- 搜索区域 -->
    <div class="search-section">
      <div class="search-header">
        <el-icon class="search-icon"><FolderOpened /></el-icon>
        <span class="search-title">分类检索</span>
      </div>
      <div class="search-body">
        <el-form :model="searchForm" >
          <el-row :gutter="30">
            <el-col :span="6">
              <el-form-item label="分类名称">
                <el-input
                    v-model="searchForm.name"
                    placeholder="请输入分类名称"
                    clearable
                    prefix-icon="Search"
                    @keyup.enter="handleSearch"
                />
              </el-form-item>
            </el-col>

            <el-col :span="6">
              <el-form-item label="父分类">
                <el-select
                    v-model="searchForm.parentId"
                    placeholder="请选择父分类"
                    clearable
                >
                  <el-option
                      v-for="cat in parentCategoryList"
                      :key="cat.id"
                      :label="cat.name"
                      :value="cat.id"
                  />
                </el-select>
              </el-form-item>
            </el-col>

            <el-col :span="6" :offset="5">
              <el-form-item>
                <el-button type="primary" class="btn-search" @click="handleSearch">
                  <el-icon><Search /></el-icon>
                  搜索
                </el-button>
                <el-button class="btn-reset" @click="handleReset">
                  <el-icon><Refresh /></el-icon>
                  重置
                </el-button>
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
      </div>
    </div>

    <!-- 表格区域 -->
    <div class="table-section">
      <div class="table-header">
        <div class="header-left">
          <span class="table-title">分类列表</span>
          <span class="table-count">共 {{ tableData.length }} 个分类</span>
        </div>
        <el-button type="primary" class="btn-add" v-permission="'category:add'" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          新增分类
        </el-button>
      </div>

      <el-table
          :data="tableData"
          v-loading="loading"
          class="category-table"
      >
        <el-table-column type="index" label="编号" width="60" align="center">
          <template #default="{ $index }">
            <span class="row-index">{{ $index + 1 }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="name" label="分类名称" min-width="160">
          <template #default="{ row }">
            <div class="name-cell">
              <el-icon class="folder-icon"><Folder /></el-icon>
              <span class="name-text">{{ row.name }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="parentName" label="父分类" width="160" align="center">
          <template #default="{ row }">
            <span v-if="row.parentName" class="parent-badge">
              {{ row.parentName }}
            </span>
            <span v-else class="root-badge">根分类</span>
          </template>
        </el-table-column>

        <el-table-column prop="sortOrder" label="排序" width="100" align="center">
          <template #default="{ row }">
            <span class="sort-badge">{{ row.sortOrder ?? 0 }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="createTime" label="创建时间" width="170" align="center">
          <template #default="{ row }">
            <div class="time-cell">
              <el-icon><Clock /></el-icon>
              <span>{{ row.createTime || '—' }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="updateTime" label="更新时间" width="170" align="center">
          <template #default="{ row }">
            <div class="time-cell">
              <el-icon><Clock /></el-icon>
              <span>{{ row.updateTime || '—' }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="220" align="center" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <button class="action-btn edit" v-permission="'category:edit'" @click="handleEdit(row)">
                <el-icon><Edit /></el-icon>
                编辑
              </button>
              <button class="action-btn delete" v-permission="'category:delete'" @click="handleDelete(row)">
                <el-icon><Delete /></el-icon>
                删除
              </button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 新增/编辑对话框 -->
    <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="480px"
        :close-on-click-modal="false"
        class="category-dialog"
    >
      <div class="dialog-content">
        <el-form ref="formRef" :model="formData" :rules="formRules" label-width="90px" class="category-form">
          <el-form-item label="分类名称" prop="name">
            <el-input
                v-model="formData.name"
                placeholder="请输入分类名称"
                maxlength="50"
                show-word-limit
            />
          </el-form-item>

          <el-form-item label="父分类" prop="parentId">
            <el-select
                v-model="formData.parentId"
                placeholder="不选则为根分类"
                clearable
                style="width: 100%"
            >
              <el-option
                  v-for="cat in parentCategoryList"
                  :key="cat.id"
                  :label="cat.name"
                  :value="cat.id"
              />
            </el-select>
          </el-form-item>

          <el-form-item label="排序" prop="sortOrder">
            <el-input-number
                v-model="formData.sortOrder"
                :min="0"
                :max="999"
                controls-position="right"
                style="width: 100%"
            />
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
  Folder, FolderOpened, Clock
} from '@element-plus/icons-vue'
import { categoryAPI } from '@/api/category.js'

// ===================== 数据定义 =====================

const loading = ref(false)
const submitLoading = ref(false)

const searchForm = reactive({
  name: '',
  parentId: null
})

const tableData = ref([])

// 父分类列表（parentId 为 null 的根分类，用于下拉选择）
const parentCategoryList = ref([])

const dialogVisible = ref(false)
const dialogTitle = computed(() => formData.id ? '编辑分类' : '新增分类')
const formRef = ref()

const formData = reactive({
  id: null,
  name: '',
  parentId: null,
  sortOrder: 0
})

const formRules = {
  name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
    { max: 50, message: '分类名称长度不能超过50', trigger: 'blur' }
  ]
}

// ===================== 方法 =====================

/**
 * 加载分类列表
 */
const loadData = async () => {
  loading.value = true
  try {
    const params = {}
    if (searchForm.name) params.name = searchForm.name
    if (searchForm.parentId) params.parentId = searchForm.parentId

    const data = await categoryAPI.list(params)
    tableData.value = data || []
  } catch (error) {
    console.error('加载分类列表失败', error)
  } finally {
    loading.value = false
  }
}

/**
 * 加载父分类列表（只查根分类，parentId 为 null 的）
 */
const loadParentList = async () => {
  try {
    const data = await categoryAPI.list({})
    // 所有分类都可以作为父分类
    parentCategoryList.value = data || []
  } catch (error) {
    console.error('加载父分类失败', error)
  }
}

const handleSearch = () => {
  loadData()
}

const handleReset = () => {
  searchForm.name = ''
  searchForm.parentId = null
  loadData()
}

const handleAdd = () => {
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  resetForm()
  Object.assign(formData, {
    id: row.id,
    name: row.name,
    parentId: row.parentId,
    sortOrder: row.sortOrder ?? 0
  })
  dialogVisible.value = true
}

const handleDelete = (row) => {
  ElMessageBox.confirm(`确定要删除分类"${row.name}"吗？`, '提示', {
    type: 'warning',
    confirmButtonText: '确定',
    cancelButtonText: '取消'
  }).then(async () => {
    try {
      await categoryAPI.remove(row.id)
      ElMessage.success('删除成功')
      loadData()
      loadParentList()
    } catch (error) {
      console.error('删除失败', error)
    }
  }).catch(() => {})
}

const resetForm = () => {
  formData.id = null
  formData.name = ''
  formData.parentId = null
  formData.sortOrder = 0
}

const handleSubmit = () => {
  formRef.value.validate(async (valid) => {
    if (!valid) return

    submitLoading.value = true
    try {
      if (formData.id) {
        await categoryAPI.update(formData)
        ElMessage.success('更新成功')
      } else {
        await categoryAPI.save(formData)
        ElMessage.success('新增成功')
      }
      dialogVisible.value = false
      loadData()
      loadParentList()
    } catch (error) {
      console.error('提交失败', error)
    } finally {
      submitLoading.value = false
    }
  })
}

// ===================== 生命周期 =====================
onMounted(async () => {
  await loadParentList()
  loadData()
})
</script>

<style scoped>
.category-container {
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
  transition:all 0.3s ease;
}

.search-section:hover{
  box-shadow:0 8px 20px rgba(102,126,234,0.5);
  transform:scale(1.005);
}

.search-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;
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

.search-body {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  padding: 20px;
}

.search-body :deep(.el-form-item) {
  margin-bottom: 0;
}

.search-body :deep(.el-form-item__label) {
  font-weight: 500;
  color: #303133;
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
.category-table {
  border-radius: 8px;
  overflow: hidden;
}

.category-table :deep(.el-table__header-wrapper th) {
  background: linear-gradient(180deg, #f8f9fa 0%, #f0f2f5 100%) !important;
  color: #303133;
  font-weight: 600;
  font-size: 14px;
  border-bottom: none;
  padding: 14px 0;
}

.category-table :deep(.el-table__row) {
  transition: all 0.3s ease;
}

.category-table :deep(.el-table__row:hover > td) {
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

.name-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.folder-icon {
  color: #667eea;
  font-size: 18px;
}

.name-text {
  font-weight: 500;
  color: #303133;
}

.parent-badge {
  display: inline-block;
  padding: 4px 12px;
  background: rgba(102, 126, 234, 0.1);
  color: #667eea;
  border-radius: 12px;
  font-size: 13px;
}

.root-badge {
  display: inline-block;
  padding: 4px 12px;
  background: rgba(245, 158, 11, 0.1);
  color: #f59e0b;
  border-radius: 12px;
  font-size: 13px;
}

.sort-badge {
  display: inline-block;
  min-width: 32px;
  padding: 4px 10px;
  background: #f4f4f5;
  color: #606266;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
}

.time-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #909399;
  font-size: 13px;
}

.time-cell .el-icon {
  font-size: 14px;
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

.action-btn.delete:hover {
  background: #f5576c;
  color: white;
}

/* ========== 对话框 ========== */
.category-dialog :deep(.el-dialog) {
  border-radius: 16px;
  overflow: hidden;
}

.category-dialog :deep(.el-dialog__header) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 16px 20px;
  margin: 0;
}

.category-dialog :deep(.el-dialog__title) {
  color: white;
  font-weight: 600;
}

.category-dialog :deep(.el-dialog__headerbtn .el-dialog__close) {
  color: white;
}

.dialog-content {
  padding: 24px 20px 0;
}

.category-form :deep(.el-form-item__label) {
  font-weight: 500;
  color: #303133;
}

.category-form :deep(.el-input__wrapper),
.category-form :deep(.el-select .el-input__wrapper),
.category-form :deep(.el-input-number) {
  border-radius: 8px;
}

.category-form :deep(.el-input__wrapper:focus-within),
.category-form :deep(.el-select .el-input__wrapper:focus-within) {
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
</style>