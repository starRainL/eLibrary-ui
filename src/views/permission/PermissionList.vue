<template>
  <div class="permission-container">
    <!-- 搜索区域 -->
    <div class="search-section">
      <div class="search-header">
        <el-icon class="search-icon"><Lock /></el-icon>
        <span class="search-title">权限检索</span>
      </div>
      <el-form :model="searchForm" class="search-form">
        <div class="search-grid">
          <el-form-item label="权限名称">
            <el-input
                v-model="searchForm.permissionName"
                placeholder="请输入权限名称"
                clearable
                prefix-icon="Search"
            />
          </el-form-item>
          <el-form-item label="权限编码">
            <el-input
                v-model="searchForm.permissionCode"
                placeholder="请输入权限编码"
                clearable
                prefix-icon="Lock"
            />
          </el-form-item>
          <el-form-item label="类型">
            <el-select
                v-model="searchForm.type"
                placeholder="全部类型"
                clearable
            >
              <el-option label="分类" :value="3" />
              <el-option label="菜单" :value="1" />
              <el-option label="按钮" :value="2" />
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
          <el-button class="btn-expand" @click="expandAll(true)">
            <el-icon><ArrowDown /></el-icon>
            全部展开
          </el-button>
          <el-button class="btn-expand" @click="expandAll(false)">
            <el-icon><ArrowUp /></el-icon>
            全部收起
          </el-button>
        </div>
      </el-form>
    </div>

    <!-- 表格区域 -->
    <div class="table-section">
      <div class="table-header">
        <div class="header-left">
          <span class="table-title">权限列表</span>
          <span class="table-count">共 {{ totalCount }} 项权限</span>
        </div>
        <el-button type="primary" class="btn-add" @click="handleAdd(null, 3)">
          <el-icon><Plus /></el-icon>
          新增权限
        </el-button>
      </div>

      <!-- 使用 el-table 原生树形（保留 children，支持展开收起） -->
      <el-table
          :data="filteredTreeData"
          v-loading="loading"
          class="permission-table"
          row-key="id"
          :tree-props="{ children: 'children' }"
          ref="tableRef"
          :header-cell-style="{ background: 'transparent' }"
      >
        <el-table-column prop="permissionName" label="权限名称" min-width="200">
          <template #default="{ row }">
            <div class="name-cell">
              <el-icon v-if="row.type === 3" class="category-icon"><Grid /></el-icon>
              <el-icon v-else-if="row.type === 1" class="menu-icon"><Folder /></el-icon>
              <el-icon v-else class="btn-icon"><Operation /></el-icon>
              <span class="name-text">{{ row.permissionName }}</span>
              <el-tag v-if="row.type === 3" size="small" class="type-tag category-tag">分类</el-tag>
              <el-tag v-else-if="row.type === 1" size="small" class="type-tag menu-tag">菜单</el-tag>
              <el-tag v-else size="small" class="type-tag btn-tag">按钮</el-tag>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="permissionCode" label="权限编码" width="200">
          <template #default="{ row }">
            <code class="code-cell">{{ row.permissionCode }}</code>
          </template>
        </el-table-column>

        <el-table-column prop="path" label="路由路径" width="150">
          <template #default="{ row }">
            <span v-if="row.path" class="path-cell">{{ row.path }}</span>
            <span v-else class="text-muted">—</span>
          </template>
        </el-table-column>

        <el-table-column prop="component" label="组件路径" width="180">
          <template #default="{ row }">
            <span v-if="row.component" class="component-cell">{{ row.component }}</span>
            <span v-else class="text-muted">—</span>
          </template>
        </el-table-column>

        <el-table-column prop="icon" label="图标" width="80" align="center">
          <template #default="{ row }">
            <el-icon v-if="row.icon" class="icon-cell"><component :is="row.icon" /></el-icon>
            <span v-else class="text-muted">—</span>
          </template>
        </el-table-column>

        <el-table-column prop="sortOrder" label="排序" width="80" align="center">
          <template #default="{ row }">
            <span class="sort-value">{{ row.sortOrder ?? 0 }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="320" align="center" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <!-- 分类下可以新增：子分类、子菜单 -->
              <!-- 分类下可以新增子项（分类/菜单均可在弹窗中选择） -->
              <button
                  v-if="row.type === 3"
                  class="action-btn add-child"
                  @click="handleAdd(row.id, 3)"
              >
                <el-icon><Plus /></el-icon>
                挂载
              </button>
              <!-- 菜单下可以新增：按钮 -->
              <button
                  v-if="row.type === 1"
                  class="action-btn add-child"
                  @click="handleAdd(row.id, 2)"
              >
                <el-icon><Plus /></el-icon>
                挂载
              </button>
              <button class="action-btn edit" @click="handleEdit(row)">
                <el-icon><Edit /></el-icon>
                编辑
              </button>
              <button class="action-btn delete" @click="handleDelete(row)">
                <el-icon><Delete /></el-icon>
                删除
              </button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 新增/编辑弹窗 -->
    <el-dialog
        v-model="editVisible"
        :title="isEdit ? '编辑权限' : getAddTitle(editForm.type)"
        width="560px"
        :close-on-click-modal="false"
        class="edit-dialog"
    >
      <div class="dialog-content">
        <el-form ref="formRef" :model="editForm" :rules="formRules" label-width="110px" class="edit-form">
          <div class="form-section">
            <div class="section-title">基本信息</div>

            <el-form-item label="权限类型" prop="type">
              <el-radio-group v-model="editForm.type" :disabled="isEdit">
                <el-radio :value="3">
                  <el-icon><Grid /></el-icon>
                  分类
                </el-radio>
                <el-radio :value="1">
                  <el-icon><Folder /></el-icon>
                  菜单
                </el-radio>
                <el-radio :value="2">
                  <el-icon><Operation /></el-icon>
                  按钮
                </el-radio>
              </el-radio-group>
            </el-form-item>

            <el-form-item label="权限名称" prop="permissionName">
              <el-input
                  v-model="editForm.permissionName"
                  :placeholder="editForm.type === 1 ? '请输入菜单名称（如：图书管理）' : '请输入按钮名称（如：新增图书）'"
                  maxlength="50"
                  show-word-limit
              />
            </el-form-item>

            <el-form-item label="权限编码" prop="permissionCode">
              <el-input
                  v-model="editForm.permissionCode"
                  :placeholder="editForm.type === 1 ? '请输入菜单编码（如：system）' : '请输入按钮编码（如：book:add）'"
                  maxlength="100"
                  show-word-limit
              />
              <div class="form-tip">
                <el-icon><InfoFilled /></el-icon>
                按钮权限编码格式建议：模块:操作（如 book:add、user:edit）
              </div>
            </el-form-item>

            <el-form-item label="父级权限" prop="parentId">
              <el-tree-select
                  v-model="editForm.parentId"
                  :data="parentTreeOptions"
                  :props="{ label: 'permissionName', value: 'id', children: 'children' }"
                  placeholder="不选则为顶级菜单"
                  check-strictly
                  clearable
                  :render-after-expand="false"
                  style="width: 100%"
              />
            </el-form-item>
          </div>

          <!-- 菜单配置：菜单和分类都可以配置图标；只有菜单需要路由和组件 -->
          <div v-if="editForm.type === 1 || editForm.type === 3" class="form-section">
            <div class="section-title">{{ editForm.type === 1 ? '菜单配置' : '分类配置' }}</div>

            <!-- 菜单特有的：路由路径、组件路径 -->
            <template v-if="editForm.type === 1">
              <el-form-item label="路由路径" prop="path">
                <el-input
                    v-model="editForm.path"
                    placeholder="请输入路由路径（如：/book）"
                    maxlength="100"
                />
              </el-form-item>

              <el-form-item label="组件路径" prop="component">
                <el-input
                    v-model="editForm.component"
                    placeholder="请输入组件路径（如：book/BookList）"
                    maxlength="100"
                />
              </el-form-item>
            </template>

            <!-- 菜单和分类都可以配置图标 -->
            <el-form-item label="图标" prop="icon">
              <el-input
                  v-model="editForm.icon"
                  :placeholder="editForm.type === 1 ? '请输入菜单图标名称（如：Reading、Folder）' : '请输入分类图标名称（如：Grid、Menu）'"
                  maxlength="50"
              />
            </el-form-item>
          </div>

          <div class="form-section">
            <div class="section-title">显示配置</div>
            <el-form-item label="排序序号" prop="sortOrder">
              <el-input-number
                  v-model="editForm.sortOrder"
                  :min="0"
                  :max="999"
                  controls-position="right"
                  style="width: 100%"
              />
              <div class="form-tip">
                <el-icon><InfoFilled /></el-icon>
                数字越小越靠前
              </div>
            </el-form-item>
          </div>
        </el-form>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button class="btn-cancel" @click="editVisible = false">取消</el-button>
          <el-button type="primary" class="btn-submit" :loading="submitLoading" @click="handleSubmit">
            确定保存
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Lock, Plus, Search, Refresh, Edit, Delete, Folder, Operation, InfoFilled,
  ArrowDown, ArrowUp
} from '@element-plus/icons-vue'
import { permissionAPI } from '@/api/permission.js'

// ===================== 数据定义 =====================

const loading = ref(false)
const submitLoading = ref(false)
const tableRef = ref()  // el-table 实例，用于控制展开/收起
const treeData = ref([])

const searchForm = reactive({
  permissionName: '',
  permissionCode: '',
  type: null
})

const editVisible = ref(false)
const isEdit = ref(false)
const formRef = ref()

const editForm = reactive({
  id: null,
  parentId: 0,
  permissionCode: '',
  permissionName: '',
  type: 1,
  path: '',
  component: '',
  icon: '',
  sortOrder: 0
})

const formRules = {
  permissionName: [
    { required: true, message: '请输入权限名称', trigger: 'blur' },
    { max: 50, message: '长度不能超过50', trigger: 'blur' }
  ],
  permissionCode: [
    { required: true, message: '请输入权限编码', trigger: 'blur' },
    { max: 100, message: '长度不能超过100', trigger: 'blur' }
  ],
  type: [
    { required: true, message: '请选择权限类型', trigger: 'change' }
  ]
}

// ===================== 计算属性 =====================

/**
 * 搜索过滤后的树形数据
 * 只过滤顶级节点，子节点跟随父节点显示（el-table 树形的搜索策略）
 */
const filteredTreeData = computed(() => {
  if (!searchForm.permissionName && !searchForm.permissionCode && !searchForm.type) {
    return treeData.value
  }
  // 递归搜索，找到匹配的节点，保留父节点以维持树形结构
  function filterTree(list) {
    const result = []
    for (const item of list) {
      // 检查当前节点是否匹配
      const match = (
          (!searchForm.permissionName || item.permissionName?.includes(searchForm.permissionName)) &&
          (!searchForm.permissionCode || item.permissionCode?.includes(searchForm.permissionCode)) &&
          (searchForm.type == null || item.type === searchForm.type)
      )
      // 检查子节点是否有匹配
      const filteredChildren = item.children && item.children.length > 0 ? filterTree(item.children) : []
      // 当前节点匹配，或者有子节点匹配，都保留当前节点
      if (match || filteredChildren.length > 0) {
        result.push({
          ...item,
          children: match ? (item.children || []) : filteredChildren
        })
      }
    }
    return result
  }
  return filterTree(treeData.value)
})

/**
 * 总数统计（扁平化后数）
 */
const totalCount = computed(() => {
  let count = 0
  function walk(list) {
    for (const item of list) {
      count++
      if (item.children && item.children.length > 0) walk(item.children)
    }
  }
  walk(filteredTreeData.value)
  return count
})

/**
 * 父级权限选择树（展示 分类 和 菜单，按钮不能做父级）
 */
const parentTreeOptions = computed(() => {
  const filterParents = (list) => {
    return list
        .filter(item => item.type === 1 || item.type === 3)
        .map(item => ({
          id: item.id,
          permissionName: item.permissionName,
          children: item.children ? filterParents(item.children) : []
        }))
  }
  return filterParents(treeData.value)
})

// ===================== 数据加载 =====================

const loadData = async () => {
  loading.value = true
  try {
    const data = await permissionAPI.tree()
    treeData.value = data || []
  } catch (error) {
    console.error('加载权限树失败', error)
  } finally {
    loading.value = false
  }
}

// ===================== 事件处理 =====================

const handleSearch = () => {
  // 搜索是 computed 实时过滤，不需要重新请求
}

const handleReset = () => {
  searchForm.permissionName = ''
  searchForm.permissionCode = ''
  searchForm.type = null
}

/**
 * 全部展开/收起
 * 通过遍历 el-table store 里的所有行来控制
 */
const expandAll = (isExpand) => {
  const table = tableRef.value
  if (!table) return
  // el-table 树形展开控制：遍历所有行调用 toggleRowExpansion
  const rows = []
  function collect(list) {
    for (const item of list) {
      rows.push(item)
      if (item.children && item.children.length > 0) collect(item.children)
    }
  }
  collect(filteredTreeData.value)
  rows.forEach(row => table.toggleRowExpansion(row, isExpand))
}

const handleAdd = async (parentId, type) => {
  isEdit.value = false
  Object.assign(editForm, {
    id: null,
    parentId: parentId ?? 0,
    permissionCode: '',
    permissionName: '',
    type: type || 1,
    path: '',
    component: '',
    icon: '',
    sortOrder: 0
  })
  editVisible.value = true
}

/**
 * 根据类型获取新增弹窗标题
 */
const getAddTitle = (type) => {
  if (type === 3) return '新增分类'
  if (type === 1) return '新增菜单'
  if (type === 2) return '新增按钮'
  return '新增权限'
}

const handleEdit = async (row) => {
  isEdit.value = true
  try {
    const data = await permissionAPI.getById(row.id)
    Object.assign(editForm, {
      id: data.id,
      parentId: data.parentId ?? 0,
      permissionCode: data.permissionCode,
      permissionName: data.permissionName,
      type: data.type,
      path: data.path || '',
      component: data.component || '',
      icon: data.icon || '',
      sortOrder: data.sortOrder ?? 0
    })
    editVisible.value = true
  } catch (error) {
    console.error('加载权限详情失败', error)
  }
}

const handleDelete = (row) => {
  ElMessageBox.confirm(
      `确定要删除"${row.permissionName}"吗？${row.children && row.children.length > 0 ? '该权限下还有子权限，请先删除子权限。' : ''}`,
      '删除确认',
      {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    try {
      await permissionAPI.remove(row.id)
      ElMessage.success('删除成功')
      loadData()
    } catch (error) {
      ElMessage.error(error.message || '删除失败')
    }
  }).catch(() => {})
}

const handleSubmit = async () => {
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  submitLoading.value = true
  try {
    const payload = {
      permissionCode: editForm.permissionCode,
      permissionName: editForm.permissionName,
      type: editForm.type,
      parentId: editForm.parentId || 0,
      sortOrder: editForm.sortOrder || 0
    }

    // 菜单：需要 path / component / icon
    if (editForm.type === 1) {
      payload.path = editForm.path || null
      payload.component = editForm.component || null
      payload.icon = editForm.icon || null
    }
    // 分类：只需要 icon，不需要 path/component（置空避免脏数据）
    if (editForm.type === 3) {
      payload.path = null
      payload.component = null
      payload.icon = editForm.icon || null
    }
    // 按钮：不需要 path/component/icon
    if (editForm.type === 2) {
      payload.path = null
      payload.component = null
      payload.icon = null
    }

    if (isEdit.value) {
      payload.id = editForm.id
      await permissionAPI.update(payload)
      ElMessage.success('修改成功')
    } else {
      await permissionAPI.save(payload)
      ElMessage.success('新增成功')
    }

    editVisible.value = false
    loadData()
  } catch (error) {
    console.error('保存失败', error)
  } finally {
    submitLoading.value = false
  }
}

// ===================== 生命周期 =====================

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.permission-container {
  padding: 0;
}


.search-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 8px 32px rgba(102, 126, 234, 0.3);
  transition: all 0.3s ease;
}

.search-section:hover {
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.5);
  transform: scale(1.005);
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
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}

.search-grid :deep(.el-form-item) {
  margin-bottom: 0;
}

.search-buttons {
  display: flex;
  justify-content: center;
  align-items: center;      /* ← 加上垂直居中 */
  gap: 12px;
  padding-top: 8px;
  border-top: 1px solid #ebeef5;
  flex-wrap: wrap;          /* ← 空间不够时允许换行，但上下居中 */
}

.btn-search,
.btn-reset,
.btn-expand {
  padding: 8px 20px !important; /* ← 统一缩小padding，避免太长 */
  font-size: 14px;
  white-space: nowrap;
}

.btn-search:hover {
  background: linear-gradient(135deg, #5a6fd6 0%, #6a4190 100%);
}

.btn-reset {
  padding: 10px 24px;
  font-weight: 500;
}

.btn-expand {
  padding: 10px 24px;
  font-weight: 500;
  background: rgba(102, 126, 234, 0.1);
  border-color: #667eea;
  color: #667eea;
}

.btn-expand:hover {
  background: #667eea;
  border-color: #667eea;
  color: white;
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
.permission-table {
  border-radius: 8px;
  overflow: hidden;
}

.permission-table :deep(.el-table__header-wrapper th) {
  background: linear-gradient(180deg, #f8f9fa 0%, #f0f2f5 100%) !important;
  color: #303133;
  font-weight: 600;
  font-size: 14px;
  border-bottom: none;
  padding: 14px 0;
}

.permission-table :deep(.el-table__row) {
  transition: all 0.3s ease;
}

.permission-table :deep(.el-table__row:hover > td) {
  background: rgba(102, 126, 234, 0.1) !important;
}

/* 名称单元格 */
.name-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.menu-icon {
  color: #667eea;
  font-size: 16px;
}

.btn-icon {
  color: #67c23a;
  font-size: 14px;
}

.name-text {
  font-weight: 500;
  color: #303133;
}

.type-tag {
  margin-left: 8px;
  font-size: 11px;
}

.menu-tag {
  background: rgba(102, 126, 234, 0.1);
  border-color: #667eea;
  color: #667eea;
}

.category-icon {
  color: #e6a23c;
  font-size: 16px;
}

.category-tag {
  background: rgba(230, 162, 60, 0.1);
  border-color: #e6a23c;
  color: #e6a23c;
}


.btn-tag {
  background: rgba(103, 194, 58, 0.1);
  border-color: #67c23a;
  color: #67c23a;
}

.code-cell {
  font-family: 'Courier New', 'Consolas', monospace;
  font-size: 12px;
  color: #606266;
  background: #f5f7fa;
  padding: 2px 8px;
  border-radius: 4px;
}

.path-cell,
.component-cell {
  font-size: 13px;
  color: #606266;
  font-family: 'Consolas', monospace;
}

.icon-cell {
  font-size: 18px;
  color: #667eea;
}

.sort-value {
  display: inline-block;
  min-width: 32px;
  padding: 4px 10px;
  background: #f4f4f5;
  color: #606266;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
}

.text-muted {
  color: #c0c4cc;
  font-size: 13px;
}


.action-buttons {
  display: flex;
  gap: 6px;
  justify-content: center;
  flex-wrap: wrap;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.action-btn.add-child {
  background: rgba(103, 194, 58, 0.1);
  color: #67c23a;
}

.action-btn.add-child:hover {
  background: #67c23a;
  color: white;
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

/* ========== 对话框（与图书管理一致） ========== */
.edit-dialog :deep(.el-dialog) {
  border-radius: 16px;
  overflow: hidden;
}

.edit-dialog :deep(.el-dialog__header) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 16px 20px;
  margin: 0;
}

.edit-dialog :deep(.el-dialog__title) {
  color: white;
  font-weight: 600;
}

.edit-dialog :deep(.el-dialog__headerbtn .el-dialog__close) {
  color: white;
}

.dialog-content {
  padding: 24px 20px 0;
}

.form-section {
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px dashed #ebeef5;
}

.form-section:last-of-type {
  border-bottom: none;
  margin-bottom: 0;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 16px;
  padding-left: 10px;
  border-left: 3px solid #667eea;
}

.form-tip {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
}

.form-tip .el-icon {
  font-size: 14px;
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

/* 响应式 */
@media (max-width: 1200px) {
  .search-grid {
    grid-template-columns: 1fr;
  }
}
</style>