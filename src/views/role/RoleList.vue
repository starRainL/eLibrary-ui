<template>
  <div class="role-container">
    <!-- 搜索区域 -->
    <div class="search-section">
      <div class="search-header">
        <el-icon class="search-icon"><UserFilled /></el-icon>
        <span class="search-title">角色管理</span>
      </div>

      <el-form :model="searchForm" class="search-form">
        <div class="search-grid">
          <el-form-item label="角色名称">
            <el-input v-model="searchForm.roleName" placeholder="请输入角色名称" clearable />
          </el-form-item>
          <el-form-item label="角色编码">
            <el-input v-model="searchForm.roleCode" placeholder="请输入角色编码" clearable />
          </el-form-item>
        </div>
        <div class="search-buttons">
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="handleReset">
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
          <span class="table-title">角色列表</span>
          <span class="table-count">共 {{ tableData.length }} 个角色</span>
        </div>
        <el-button type="primary" v-permission="'role:add'" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          新增角色
        </el-button>
      </div>

      <el-table :data="filteredData" v-loading="loading" class="role-table">
        <el-table-column type="index" label="编号" width="60" align="center">
          <template #default="{ $index }">
            <span class="row-index">{{ $index + 1 }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="roleName" label="角色名称" width="150">
          <template #default="{ row }">
            <span class="role-name">{{ row.roleName }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="roleCode" label="角色编码" width="120">
          <template #default="{ row }">
            <el-tag effect="plain" class="code-tag">{{ row.roleCode }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="description" label="描述" min-width="150" show-overflow-tooltip />


        <el-table-column label="操作" width="200" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleDetail(row)">
              <el-icon><View /></el-icon>
              详情
            </el-button>
            <el-button type="primary" link v-permission="'role:edit'" @click="handleEdit(row)">
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
            <el-button type="danger" link v-permission="'role:delete'" @click="handleDelete(row)">
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="角色详情" width="650px" class="detail-dialog">
      <div v-if="currentRole" class="detail-content">
        <div class="detail-section">
          <div class="section-title">基本信息</div>
          <div class="detail-grid">
            <div class="detail-item">
              <span class="detail-label">角色名称：</span>
              <span class="detail-value">{{ currentRole.roleName }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">角色编码：</span>
              <el-tag effect="plain">{{ currentRole.roleCode }}</el-tag>
            </div>
            <div class="detail-item-full">
              <span class="detail-label">描述：</span>
              <span class="detail-value">{{ currentRole.description || '无' }}</span>
            </div>
          </div>
        </div>

        <div class="detail-section">
          <div class="section-title">拥有权限</div>
          <el-tree
              v-if="currentRole.permissionList && currentRole.permissionList.length"
              :data="currentRole.permissionList"
              :props="{ label: 'permissionName', children: 'children' }"
              default-expand-all
              class="permission-tree"
          >
            <template #default="{ data }">
              <span class="tree-label">
                <el-icon v-if="data.type === 1" class="tree-menu-icon"><Folder /></el-icon>
                <el-icon v-else class="tree-btn-icon"><Minus /></el-icon>
                {{ data.permissionName }}
              </span>
            </template>
          </el-tree>
          <el-empty v-else description="暂无权限" />
        </div>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="editVisible" :title="isEdit ? '编辑角色' : '新增角色'" width="800px" class="edit-dialog">
      <div class="edit-content">
        <!-- 基本信息 -->
        <div class="form-section">
          <div class="section-title">基本信息</div>
          <el-form ref="formRef" :model="editForm" :rules="formRules" label-width="100px" class="role-form">
            <el-form-item label="角色名称" prop="roleName">
              <el-input v-model="editForm.roleName" placeholder="请输入角色名称" maxlength="50" show-word-limit />
            </el-form-item>
            <el-form-item label="角色编码" prop="roleCode">
              <el-input v-model="editForm.roleCode" placeholder="请输入角色编码（如 ADMIN）" maxlength="50" :disabled="isEdit" />
            </el-form-item>
            <el-form-item label="描述" prop="description">
              <el-input v-model="editForm.description" type="textarea" placeholder="请输入角色描述" :rows="3" maxlength="255" show-word-limit />
            </el-form-item>
          </el-form>
        </div>

        <!-- 权限分配 -->
        <div class="form-section">
          <div class="section-title">分配权限</div>
          <div class="perm-layout">
            <!-- 左侧：权限树 -->
            <div class="perm-tree-wrapper">
              <div class="tree-header">
                <span>权限列表</span>
                <div class="tree-actions">
                  <el-button size="small" @click="expandAll">展开全部</el-button>
                  <el-button size="small" @click="collapseAll">收起全部</el-button>
                </div>
              </div>
              <el-tree
                  ref="treeRef"
                  :data="permissionTree"
                  :props="{ label: 'permissionName', children: 'children' }"
                  node-key="id"
                  show-checkbox
                  check-strictly
                  :expand-on-click-node="false"
                  @check="handleCheck"
              />
            </div>

            <!-- 右侧：已选权限 -->
            <div class="selected-panel">
              <div class="selected-header">
                <span>已选权限</span>
                <el-button size="small" link type="danger" @click="clearSelection">清空</el-button>
              </div>
              <div class="selected-content">
                <el-tree
                    v-if="selectedMenus.length > 0"
                    :data="selectedMenus"
                    :props="{ label: 'permissionName', children: 'children' }"
                    default-expand-all
                    class="selected-tree"
                >
                  <template #default="{ data }">
                    <span class="tree-label">
                      <el-icon v-if="data.type === 1" class="tree-menu-icon"><Folder /></el-icon>
                      <el-icon v-else class="tree-btn-icon"><Minus /></el-icon>
                      {{ data.permissionName }}
                    </span>
                  </template>
                </el-tree>
                <el-empty v-else description="暂未选择任何权限" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import {ref, reactive, computed, onMounted, nextTick} from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  UserFilled, Search, Refresh, Plus, Edit, Delete, View,
  Folder, Minus
} from '@element-plus/icons-vue'
import { roleAPI } from '@/api/role.js'
import { permissionAPI } from '@/api/permission.js'

// ===================== 递归工具函数 =====================

/**
 * 递归获取一个节点的所有后代ID（不含自身）
 * 用于勾选父节点时向下联动所有子孙节点
 */
const getDescendantIds = (node) => {
  let ids = []
  if (node.children) {
    for (const child of node.children) {
      ids.push(child.id)
      ids = ids.concat(getDescendantIds(child))
    }
  }
  return ids
}

/**
 * 递归查找某个节点的父节点
 * 用于勾选子节点时向上联动父节点
 */
const findParentNode = (tree, childId) => {
  for (const node of tree) {
    if (node.children) {
      if (node.children.some(c => c.id === childId)) {
        return node
      }
      const found = findParentNode(node.children, childId)
      if (found) return found
    }
  }
  return null
}

/**
 * 获取某个节点的所有祖先ID（直接父 → 祖父 → ... → 根）
 * 用于勾选子节点时逐级向上勾选每一级父节点
 */
const getAncestorIds = (tree, childId) => {
  const ids = []
  let currentId = childId
  while (true) {
    const parent = findParentNode(tree, currentId)
    if (!parent) break
    ids.push(parent.id)
    currentId = parent.id
  }
  return ids
}

/**
 * 回显时补齐已勾选节点缺失的祖先节点
 * 场景：数据库中只存了子节点ID，没存父节点ID，打开对话框视觉上父节点未勾
 */
const ensureAncestorsChecked = () => {
  if (!treeRef.value) return
  const checkedIds = new Set(treeRef.value.getCheckedKeys())
  let changed = false
  for (const id of [...checkedIds]) {
    const ancestorIds = getAncestorIds(permissionTree.value, id)
    for (const aid of ancestorIds) {
      if (!checkedIds.has(aid)) {
        checkedIds.add(aid)
        changed = true
      }
    }
  }
  if (changed) {
    treeRef.value.setCheckedKeys([...checkedIds])
  }
}

// ===================== 数据定义 =====================

const loading = ref(false)
const submitLoading = ref(false)
const tableData = ref([])
const permissionTree = ref([])
const treeRef = ref()
const formRef = ref()

const searchForm = reactive({
  roleName: '',
  roleCode: ''
})

const editVisible = ref(false)
const isEdit = ref(false)
const editForm = reactive({
  id: null,
  roleName: '',
  roleCode: '',
  description: '',
  permissionIds: []
})

const currentRole = ref(null)
const detailVisible = ref(false)

// ===================== 计算属性 =====================

const filteredData = computed(() => {
  return tableData.value.filter(item => {
    if (searchForm.roleName && !item.roleName.includes(searchForm.roleName)) return false
    if (searchForm.roleCode && !item.roleCode.toLowerCase().includes(searchForm.roleCode.toLowerCase())) return false
    return true
  })
})

const formRules = {
  roleName: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
  roleCode: [{ required: true, message: '请输入角色编码', trigger: 'blur' }]
}

const selectedMenus = computed(() => {
  const ids = editForm.permissionIds
  if (!ids || ids.length === 0) return []

  // 递归过滤：只保留被选中的节点及其子节点中被选中的
  const filterTree = (list) => {
    return list
        .filter(item => ids.includes(item.id))
        .map(item => ({
          ...item,
          children: item.children && item.children.length > 0
              ? filterTree(item.children)
              : []
        }))
  }
  return filterTree(permissionTree.value)
})

// ===================== 数据加载 =====================

const loadData = async () => {
  loading.value = true
  try {
    const data = await roleAPI.list()
    tableData.value = data || []
  } catch (error) {
    console.error('加载角色列表失败', error)
  } finally {
    loading.value = false
  }
}

const loadPermissionTree = async () => {
  try {
    const data = await permissionAPI.tree()
    permissionTree.value = data || []
  } catch (error) {
    console.error('加载权限树失败', error)
  }
}

// ===================== 事件处理 =====================

const handleSearch = () => {
  // 前端筛选，无需重新请求
}

const handleReset = () => {
  searchForm.roleName = ''
  searchForm.roleCode = ''
}

const handleDetail = async (row) => {
  try {
    const data = await roleAPI.getById(row.id)
    currentRole.value = data
    detailVisible.value = true
  } catch (error) {
    console.error('加载角色详情失败', error)
  }
}

const handleAdd = async () => {
  isEdit.value = false
  Object.assign(editForm, {
    id: null,
    roleName: '',
    roleCode: '',
    description: '',
    permissionIds: []
  })
  // 先确保权限树加载完成
  if (permissionTree.value.length === 0) {
    await loadPermissionTree()
  }
  editVisible.value = true
  // 弹窗打开后，el-tree 渲染完成，再清空勾选
  await nextTick(() => {
    if (treeRef.value) {
      // 递归收集所有叶子节点（没有 children 的节点）的 ID
      const collectLeafIds = (list) => {
        let ids = []
        for (const item of list) {
          if (item.children && item.children.length > 0) {
            ids = ids.concat(collectLeafIds(item.children))
          } else {
            ids.push(item.id)
          }
        }
        return ids
      }
      const allLeafIds = collectLeafIds(permissionTree.value)
      const leafOnlyIds = editForm.permissionIds.filter(id => allLeafIds.includes(id))
      treeRef.value.setCheckedKeys(leafOnlyIds)
      // 补齐已选节点缺失的所有祖先节点，并同步到表单
      ensureAncestorsChecked()
      editForm.permissionIds = treeRef.value.getCheckedKeys()
    }
  })
}

const handleEdit = async (row) => {
  isEdit.value = true
  try {
    // 先加载权限树
    if (permissionTree.value.length === 0) {
      await loadPermissionTree()
    }
    // 再获取角色详情
    const data = await roleAPI.getById(row.id)
    Object.assign(editForm, {
      id: data.id,
      roleName: data.roleName,
      roleCode: data.roleCode,
      description: data.description || '',
      permissionIds: data.permissionIds || []
    })
    editVisible.value = true
    await nextTick(() => {
      if (treeRef.value) {
        // check-strictly 模式下不会联动,先按原始ID精确回显
        treeRef.value.setCheckedKeys(editForm.permissionIds || [])
        // 补齐已选节点缺失的所有祖先节点（数据里只存了子ID没存父ID时）
        ensureAncestorsChecked()
        // 同步回表单，确保提交的数据和UI一致
        editForm.permissionIds = treeRef.value.getCheckedKeys()
      }
    })
  } catch (error) {
    console.error('加载角色详情失败', error)
  }
}

const handleDelete = (row) => {
  ElMessageBox.confirm(
      `确定要删除角色"${row.roleName}"吗？`,
      '删除确认',
      { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' }
  ).then(async () => {
    try {
      await roleAPI.remove(row.id)
      ElMessage.success('删除成功')
      loadData()
    } catch (error) {
      ElMessage.error(error.message || '删除失败')
    }
  }).catch(() => {})
}

/**
 * 自定义勾选联动逻辑(check-strictly 模式下手动实现)
 * 【联动规则】
 * 1. 勾选父节点 → 自动勾选所有子节点(向下联动)
 * 2. 取消父节点 → 自动取消所有子节点(向下联动)
 * 3. 勾选子节点 → 自动勾选父节点(向上联动)
 * 4. 取消子节点 → 父节点保持不变(不向上联动)
 *
 * 这样可以实现:
 * - 只给菜单查看权限:勾父节点 → 取消所有子按钮 → 父节点保持勾选
 * - 给全部权限:勾父节点 → 自动全选子节点
 * - 给部分权限:勾父节点 → 取消不需要的子按钮 → 父节点保持勾选
 *
 * @param data       当前操作的节点数据
 * @param checkedInfo el-tree 返回的勾选信息 { checkedKeys, ... }
 */
const handleCheck = (data, { checkedKeys }) => {
  if (!treeRef.value) return

  const isChecked = checkedKeys.includes(data.id)
  const hasChildren = data.children && data.children.length > 0
  const currentKeys = new Set(treeRef.value.getCheckedKeys())

  if (isChecked) {
    // ---- 勾选操作：向下全选后代 + 向上全选祖先（两个方向不互斥） ----
    if (hasChildren) {
      const descendantIds = getDescendantIds(data)
      descendantIds.forEach(id => currentKeys.add(id))
    }
    // 不管有没有 children，只要被勾选就逐级向上勾选所有祖先
    const ancestorIds = getAncestorIds(permissionTree.value, data.id)
    ancestorIds.forEach(id => currentKeys.add(id))
  } else {
    // ---- 取消操作：向下取消所有后代，父节点保持不变 ----
    if (hasChildren) {
      const descendantIds = getDescendantIds(data)
      descendantIds.forEach(id => currentKeys.delete(id))
    }
    // 取消时不向上联动（父节点保持不变）
  }

  treeRef.value.setCheckedKeys([...currentKeys])
  editForm.permissionIds = treeRef.value.getCheckedKeys()
}

const expandAll = () => {
  if (treeRef.value) {
    // 递归展开所有节点
    const nodes = treeRef.value.store._getAllNodes()
    nodes.forEach(node => { node.expanded = true })
  }
}

const collapseAll = () => {
  if (treeRef.value) {
    const nodes = treeRef.value.store._getAllNodes()
    nodes.forEach(node => { node.expanded = false })
  }
}

const clearSelection = () => {
  editForm.permissionIds = []
  if (treeRef.value) {
    treeRef.value.setCheckedKeys([])
  }
}

const handleSubmit = async () => {
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  submitLoading.value = true
  try {
    const data = {
      roleName: editForm.roleName,
      roleCode: editForm.roleCode,
      description: editForm.description,
      permissionIds: editForm.permissionIds
    }

    if (isEdit.value) {
      data.id = editForm.id
      await roleAPI.update(data)
      ElMessage.success('修改成功')
    } else {
      await roleAPI.save(data)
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
  loadPermissionTree()
})
</script>

<style scoped>
.role-container {
  padding: 0;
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
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}

.search-grid :deep(.el-form-item) {
  margin-bottom: 0;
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

.table-header .el-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  font-weight: 500;
}

/* ========== 表格样式 ========== */
.role-table {
  border-radius: 8px;
  overflow: hidden;
}

.role-table :deep(.el-table__header-wrapper th) {
  background: linear-gradient(180deg, #f8f9fa 0%, #f0f2f5 100%) !important;
  color: #303133;
  font-weight: 600;
  font-size: 14px;
}

.role-table :deep(.el-table__row:hover > td) {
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

.role-name {
  font-weight: 600;
  color: #303133;
}

.code-tag {
  font-family: 'Courier New', monospace;
  font-weight: 600;
}

/* 权限展示 */
.perm-group {
  margin-bottom: 8px;
  padding: 8px 12px;
  background: #f8f9fa;
  border-radius: 6px;
  border-left: 3px solid #667eea;
}

.perm-group:last-child {
  margin-bottom: 0;
}

.menu-name {
  display: flex;
  align-items: center;
  gap: 4px;
  font-weight: 600;
  color: #303133;
  font-size: 13px;
  margin-bottom: 4px;
}

.menu-name .el-icon {
  color: #667eea;
}

.btn-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding-left: 20px;
}

.btn-tag {
  font-size: 12px;
  border-color: #667eea;
  color: #667eea;
  background: rgba(102, 126, 234, 0.08);
}

.text-muted {
  color: #c0c4cc;
  font-size: 13px;
}

/* ========== 详情弹窗 ========== */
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
  padding: 0;
}

.detail-section {
  margin-bottom: 20px;
}

.detail-section:last-child {
  margin-bottom: 0;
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
  gap: 8px;
}

.detail-item-full {
  display: flex;
  gap: 8px;
  margin-top: 8px;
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

/* 权限树展示（el-tree 通用样式，详情弹窗 + 已选面板共用） */
.permission-tree {
  max-height: 400px;
  overflow-y: auto;
}

.permission-tree :deep(.el-tree-node__content),
.selected-tree :deep(.el-tree-node__content) {
  height: 32px;
}

.tree-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #303133;
}

.tree-menu-icon {
  color: #667eea;
  font-size: 16px;
}

.tree-btn-icon {
  color: #67c23a;
  font-size: 8px;
}

/* ========== 编辑弹窗 ========== */
.edit-dialog :deep(.el-dialog) {
  border-radius: 16px;
}

.edit-dialog :deep(.el-dialog__header) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 16px 20px;
  margin: 0;
  border-radius: 16px 16px 0 0;
}

.edit-dialog :deep(.el-dialog__title) {
  color: white;
  font-weight: 600;
}

.edit-dialog :deep(.el-dialog__headerbtn .el-dialog__close) {
  color: white;
}

.edit-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-section {
  background: #f8f9fa;
  border-radius: 12px;
  padding: 20px;
}

.role-form {
  max-width: 500px;
}

/* 权限分配布局 */
.perm-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  min-height: 350px;
}

.perm-tree-wrapper,
.selected-panel {
  background: white;
  border-radius: 10px;
  border: 1px solid #e4e7ed;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.tree-header,
.selected-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #f4f4f5;
  border-bottom: 1px solid #e4e7ed;
  font-weight: 600;
  color: #303133;
}

.tree-actions {
  display: flex;
  gap: 8px;
}

.perm-tree-wrapper :deep(.el-tree) {
  flex: 1;
  padding: 12px;
  overflow-y: auto;
}

.selected-content {
  flex: 1;
  padding: 12px;
  overflow-y: auto;
}

/* ========== 响应式 ========== */
@media (max-width: 1200px) {
  .search-grid {
    grid-template-columns: 1fr;
  }

  .perm-layout {
    grid-template-columns: 1fr;
  }

  .detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>