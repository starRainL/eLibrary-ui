<template>
  <div class="config-container">

    <!-- 顶部操作栏 -->
    <div class="hero-section">
      <div class="hero-left">
        <div class="hero-icon">
          <el-icon :size="32"><Setting /></el-icon>
        </div>
        <div class="hero-text">
          <h2 class="hero-title">系统配置中心</h2>
          <p class="hero-subtitle">管理图书馆系统的核心参数，一切尽在掌控 ✨</p>
        </div>
      </div>
      <div class="hero-right">
        <el-input
            v-model="searchKeyword"
            class="search-box"
            placeholder="🔍 搜索配置键 / 说明..."
            clearable
        >
          <template #prefix>
            <el-icon class="search-icon"><Search /></el-icon>
          </template>
        </el-input>
        <el-button v-permission="'config:add'" type="primary" class="btn-add" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          <span>新增配置</span>
        </el-button>
        <el-button class="btn-refresh" @click="handleRefresh">
          <el-icon><Refresh /></el-icon>
          <span>刷新缓存</span>
        </el-button>
      </div>
    </div>

    <!-- 统计条 -->
    <div class="stat-strip">
      <div
          v-for="(group, gName) in groupedConfig"
          :key="gName"
          class="stat-chip"
          :class="'chip-' + groupHash(gName)"
      >
        <span class="stat-emoji">{{ groupEmoji(gName) }}</span>
        <span class="stat-name">{{ gName }}</span>
        <span class="stat-count">{{ group.length }}项</span>
      </div>
    </div>

    <!-- 分组展示 -->
    <div v-loading="loading" class="config-groups">
      <template v-for="(group, groupName) in groupedConfig" :key="groupName">
        <div v-if="group.length > 0" class="config-group">
          <!-- 分组标题 -->
          <div class="group-header" :class="'gh-' + groupHash(groupName)">
            <div class="group-left">
              <span class="group-emoji">{{ groupEmoji(groupName) }}</span>
              <span class="group-title">{{ groupName }}</span>
            </div>
            <div class="group-right">
              <el-tag class="group-tag" effect="dark">共 {{ group.length }} 项</el-tag>
            </div>
          </div>

          <!-- 配置卡片网格 -->
          <div class="config-cards">
            <div
                v-for="item in group"
                :key="item.id"
                class="config-card"
                :class="'card-type-' + getTypeClass(item.configKey)"
            >
              <!-- 卡片头部 -->
              <div class="card-top">
                <div class="card-type-badge">
                  <el-icon><component :is="typeIcon(item.configKey)" /></el-icon>
                </div>
                <div class="card-key-wrap">
                  <div class="card-key">{{ item.configKey }}</div>
                  <el-tag size="small" class="card-type-tag" effect="plain">
                    {{ getTypeName(item.configKey) }}
                  </el-tag>
                </div>
              </div>

              <!-- 配置说明 -->
              <div class="card-desc">{{ item.description || '暂无说明' }}</div>

              <!-- 当前值展示 -->
              <div class="card-value-box">
                <div class="value-label">当前值</div>
                <div class="value-display">
                  <span class="value-main">{{ displayValue(item) }}</span>
                  <span v-if="getUnit(item.configKey)" class="value-unit">{{ getUnit(item.configKey) }}</span>
                </div>
              </div>

              <!-- 进度条装饰（days/count类显示进度感） -->
              <div v-if="isNumeric(item)" class="card-progress">
                <div
                    class="progress-fill"
                    :style="{ width: Math.min(100, Number(item.configValue) / progressMax(item.configKey) * 100) + '%' }"
                ></div>
              </div>

              <!-- 操作栏 -->
              <div class="card-actions">
                <el-button
                    v-permission="'config:edit'"
                    class="btn-action btn-edit"
                    link
                    @click="handleEdit(item)"
                >
                  <el-icon><Edit /></el-icon>
                  <span>修改</span>
                </el-button>
                <div class="divider-v"></div>
                <el-button
                    v-permission="'config:delete'"
                    class="btn-action btn-delete"
                    link
                    @click="handleDelete(item)"
                >
                  <el-icon><Delete /></el-icon>
                  <span>删除</span>
                </el-button>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 空状态 -->
      <div v-if="Object.values(groupedConfig).every(g => g.length === 0)" class="empty-wrap">
        <div class="empty-emoji">🧐</div>
        <div class="empty-text">没有找到匹配的配置项</div>
        <el-button type="primary" plain @click="searchKeyword = ''">清除搜索</el-button>
      </div>
    </div>

    <!-- 新增配置对话框 -->
    <el-dialog
        v-model="addDialogVisible"
        title="✨ 新增系统配置"
        width="520px"
        :close-on-click-modal="false"
        class="config-dialog add-dialog"
    >
      <div class="dialog-inner">
        <div class="tip-banner">
          <el-icon><InfoFilled /></el-icon>
          <span>配置键建议使用小写+下划线命名，一经创建不可修改</span>
        </div>
        <el-form ref="addFormRef" :model="addForm" :rules="addRules" label-width="96px" class="config-form">
          <el-form-item label="配置键" prop="configKey">
            <el-input
                v-model="addForm.configKey"
                placeholder="例如：borrow_new_feature"
            />
          </el-form-item>
          <el-form-item label="配置值" prop="configValue">
            <el-input
                v-model="addForm.configValue"
                placeholder="请输入配置值"
                type="textarea"
                :rows="2"
            />
          </el-form-item>
          <el-form-item label="配置说明" prop="description">
            <el-input
                v-model="addForm.description"
                placeholder="用一句话说明这个配置的用途..."
                type="textarea"
                :rows="2"
            />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <el-button class="btn-cancel" @click="addDialogVisible = false">取消</el-button>
          <el-button type="primary" class="btn-submit" :loading="addLoading" @click="handleAddSubmit">
            <el-icon><Check /></el-icon>
            确认创建
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 修改配置对话框 -->
    <el-dialog
        v-model="editDialogVisible"
        title="🔧 修改配置"
        width="500px"
        :close-on-click-modal="false"
        class="config-dialog edit-dialog"
    >
      <div class="dialog-inner">
        <div class="info-panel">
          <div class="info-row">
            <span class="info-label">配置键</span>
            <span class="info-value key-value">{{ editForm.configKey }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">说明</span>
            <span class="info-value">{{ editForm.description || '—' }}</span>
          </div>
        </div>
        <el-form ref="editFormRef" :model="editForm" :rules="editRules" label-width="96px" class="config-form">
          <el-form-item label="配置值" prop="configValue">
            <el-input
                v-model="editForm.configValue"
                placeholder="请输入配置值"
                :type="getInputType(editForm.configKey)"
            />
          </el-form-item>
          <el-form-item label="配置说明" prop="description">
            <el-input
                v-model="editForm.description"
                placeholder="更新说明（可选）"
                type="textarea"
                :rows="2"
            />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <el-button class="btn-cancel" @click="editDialogVisible = false">取消</el-button>
          <el-button type="primary" class="btn-submit" :loading="editLoading" @click="handleEditSubmit">
            <el-icon><Check /></el-icon>
            保存修改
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
  Setting, Refresh, Edit, Delete, Plus, Check, Search,
  InfoFilled, Calendar, Coin, User, Document, Timer,
  House, Collection, MagicStick
} from '@element-plus/icons-vue'
import { configAPI } from '@/api/config.js'

// ========== 数据 ==========

const loading = ref(false)
const searchKeyword = ref('')

const configList = ref([])

// 新增对话框
const addDialogVisible = ref(false)
const addFormRef = ref()
const addLoading = ref(false)
const addForm = reactive({
  configKey: '',
  configValue: '',
  description: ''
})
const addRules = {
  configKey: [
    { required: true, message: '配置键不能为空', trigger: 'blur' },
    { max: 100, message: '长度不能超过100', trigger: 'blur' }
  ],
  configValue: [
    { required: true, message: '配置值不能为空', trigger: 'blur' }
  ],
  description: [
    { max: 500, message: '长度不能超过500', trigger: 'blur' }
  ]
}

// 修改对话框
const editDialogVisible = ref(false)
const editFormRef = ref()
const editLoading = ref(false)
const editForm = reactive({
  id: null,
  configKey: '',
  configValue: '',
  description: ''
})
const editRules = {
  configValue: [
    { required: true, message: '配置值不能为空', trigger: 'blur' }
  ]
}

// ========== 计算属性 ==========

const filteredList = computed(() => {
  const kw = searchKeyword.value.trim().toLowerCase()
  if (!kw) return configList.value
  return configList.value.filter(item =>
      item.configKey.toLowerCase().includes(kw) ||
      (item.description || '').toLowerCase().includes(kw)
  )
})

const groupedConfig = computed(() => {
  const groups = {}
  for (const item of filteredList.value) {
    let group = '其他配置'
    if (item.configKey.startsWith('borrow_') || item.configKey.startsWith('max_')
        || item.configKey.startsWith('renew_') || item.configKey.startsWith('fine_')) {
      group = '借阅规则'
    } else if (item.configKey.startsWith('library_')) {
      group = '图书馆信息'
    } else if (item.configKey.startsWith('open_')) {
      group = '开放时间'
    }
    if (!groups[group]) groups[group] = []
    groups[group].push(item)
  }
  return groups
})

// ========== 辅助函数（分组样式映射） ==========

function groupHash(name) {
  const map = {
    '借阅规则': 'borrow',
    '图书馆信息': 'library',
    '开放时间': 'open',
    '其他配置': 'other'
  }
  return map[name] || 'other'
}

function groupEmoji(name) {
  const map = {
    '借阅规则': '📚',
    '图书馆信息': '🏛️',
    '开放时间': '🕒',
    '其他配置': '🎛️'
  }
  return map[name] || '🎛️'
}

// ========== 辅助函数（类型识别与图标） ==========

function getTypeName(key) {
  if (key.includes('days') || key.includes('count') || key.includes('max')) return '整数'
  if (key.includes('fine') || key.includes('amount') || key.includes('money')) return '金额'
  if (key.includes('name') || key.includes('addr') || key.includes('phone') || key.includes('email')) return '文本'
  if (key.includes('time') || key.includes('open') || key.includes('close')) return '时间'
  return '字符串'
}

function getTypeClass(key) {
  if (key.includes('days') || key.includes('count') || key.includes('max')) return 'int'
  if (key.includes('fine') || key.includes('amount') || key.includes('money')) return 'money'
  if (key.includes('name') || key.includes('addr') || key.includes('phone') || key.includes('email')) return 'text'
  if (key.includes('time') || key.includes('open') || key.includes('close')) return 'time'
  return 'default'
}

function typeIcon(key) {
  const c = getTypeClass(key)
  if (c === 'int') return Calendar
  if (c === 'money') return Coin
  if (c === 'time') return Timer
  if (c === 'text') return Document
  return MagicStick
}

function getInputType(key) {
  const c = getTypeClass(key)
  if (c === 'int' || c === 'money') return 'number'
  return 'text'
}

function getUnit(key) {
  if (key.includes('days')) return '天'
  if (key.includes('count') || key.includes('max')) return '本'
  if (key.includes('fine') || key.includes('amount') || key.includes('money')) return '元'
  return ''
}

function displayValue(item) {
  const u = getUnit(item.configKey)
  if (u) return item.configValue
  if (item.configKey.includes('name') && item.configValue.length > 12) {
    return item.configValue.substring(0, 12) + '...'
  }
  return item.configValue || '—'
}

function isNumeric(item) {
  const c = getTypeClass(item.configKey)
  return c === 'int' || c === 'money'
}

function progressMax(key) {
  if (key.includes('max') || key.includes('days')) {
    return Math.max(30, Number(key.includes('max') ? 10 : 60))
  }
  if (key.includes('count')) return 10
  if (key.includes('fine')) return 5
  return 100
}

// ========== 加载数据 ==========

const loadData = async () => {
  loading.value = true
  try {
    const data = await configAPI.list()
    configList.value = data || []
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

// ========== 操作 ==========

const handleAdd = () => {
  addForm.configKey = ''
  addForm.configValue = ''
  addForm.description = ''
  addDialogVisible.value = true
  nextTick(() => addFormRef.value?.clearValidate())
}

const handleAddSubmit = () => {
  addFormRef.value.validate(async (valid) => {
    if (!valid) return
    addLoading.value = true
    try {
      await configAPI.add({ ...addForm })
      ElMessage({
        message: '🎉 配置创建成功！',
        type: 'success',
        duration: 2200
      })
      addDialogVisible.value = false
      loadData()
    } catch (e) {
      console.error(e)
    } finally {
      addLoading.value = false
    }
  })
}

const handleEdit = (item) => {
  editForm.id = item.id
  editForm.configKey = item.configKey
  editForm.configValue = item.configValue
  editForm.description = item.description || ''
  editDialogVisible.value = true
  nextTick(() => editFormRef.value?.clearValidate())
}

const handleEditSubmit = () => {
  editFormRef.value.validate(async (valid) => {
    if (!valid) return
    editLoading.value = true
    try {
      await configAPI.update({
        id: editForm.id,
        configValue: editForm.configValue,
        description: editForm.description
      })
      ElMessage({
        message: '✅ 修改成功！',
        type: 'success',
        duration: 2000
      })
      editDialogVisible.value = false
      loadData()
    } catch (e) {
      console.error(e)
    } finally {
      editLoading.value = false
    }
  })
}

const handleDelete = (item) => {
  ElMessageBox.confirm(
      `删除后不可恢复，确定删除配置项「${item.configKey}」吗？`,
      '⚠️ 确认删除',
      {
        confirmButtonText: '确认删除',
        cancelButtonText: '再想想',
        type: 'warning',
        confirmButtonClass: 'btn-danger-confirm'
      }
  ).then(async () => {
    try {
      await configAPI.remove(item.id)
      ElMessage({
        message: `💨 配置「${item.configKey}」已删除`,
        type: 'success',
        duration: 2000
      })
      loadData()
    } catch (e) {
      console.error(e)
    }
  }).catch(() => {})
}

const handleRefresh = () => {
  ElMessageBox.confirm(
      '将强制从数据库重新加载所有配置到缓存，确认继续？',
      '🔄 刷新缓存',
      {
        confirmButtonText: '确认刷新',
        cancelButtonText: '取消',
        type: 'info'
      }
  ).then(async () => {
    try {
      await configAPI.refresh()
      ElMessage({
        message: '✨ 缓存已刷新！',
        type: 'success',
        duration: 2000
      })
      loadData()
    } catch (e) {
      console.error(e)
    }
  }).catch(() => {})
}

onMounted(() => loadData())
</script>

<style scoped>
/* =========================================
   容器全局
   ========================================= */
.config-container {
  padding: 0;
  min-height: 100%;
  background: linear-gradient(180deg, #f5f7ff 0%, #fafbff 40%, #ffffff 100%);
}

/* =========================================
   Hero 顶部操作栏
   ========================================= */
.hero-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 20px;
  padding: 24px 28px;
  box-shadow: 0 10px 30px rgba(102, 126, 234, 0.25);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
  margin-bottom: 20px;
  position: relative;
  overflow: hidden;
}

.hero-section::before {
  content: '';
  position: absolute;
  width: 260px;
  height: 260px;
  background: radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%);
  top: -100px;
  right: -60px;
  pointer-events: none;
}

.hero-left {
  display: flex;
  align-items: center;
  gap: 16px;
  z-index: 1;
}

.hero-icon {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  background: rgba(255,255,255,0.18);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,0.25);
}

.hero-title {
  margin: 0;
  color: #fff;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.hero-subtitle {
  margin: 4px 0 0;
  color: rgba(255,255,255,0.82);
  font-size: 13px;
}

.hero-right {
  display: flex;
  align-items: center;
  gap: 12px;
  z-index: 1;
  flex-wrap: wrap;
}

.search-box {
  width: 280px;
}
.search-box :deep(.el-input__wrapper) {
  border-radius: 12px;
  background: rgba(255,255,255,0.95);
  box-shadow: none;
  padding: 4px 14px;
}
.search-icon {
  color: #667eea;
}

.btn-add {
  background: #fff;
  color: #667eea;
  border: none;
  border-radius: 12px;
  padding: 10px 18px;
  font-weight: 600;
  transition: transform 0.2s, box-shadow 0.2s;
}
.btn-add:hover {
  background: #fff;
  color: #5568d3;
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(0,0,0,0.15);
}

.btn-refresh {
  background: rgba(255,255,255,0.18);
  color: #fff;
  border: 1px solid rgba(255,255,255,0.3);
  border-radius: 12px;
  padding: 10px 18px;
  font-weight: 500;
  transition: all 0.2s;
}
.btn-refresh:hover {
  background: rgba(255,255,255,0.28);
  color: #fff;
  transform: translateY(-2px);
}

/* =========================================
   统计条
   ========================================= */
.stat-strip {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 24px;
}
.stat-chip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px 8px 12px;
  border-radius: 999px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(0,0,0,0.04);
  border: 1px solid #edf0f7;
  font-size: 13px;
  transition: all 0.2s;
}
.stat-chip:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 14px rgba(0,0,0,0.08);
}
.stat-emoji { font-size: 16px; }
.stat-name { color: #303133; font-weight: 600; }
.stat-count {
  background: #f0f2ff;
  color: #667eea;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 600;
}
.chip-borrow { border-left: 3px solid #667eea; }
.chip-library { border-left: 3px solid #f6a623; }
.chip-open { border-left: 3px solid #21c07e; }
.chip-other { border-left: 3px solid #8b92a7; }

/* =========================================
   分组
   ========================================= */
.config-groups {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.config-group {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.group-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 18px;
  border-radius: 14px;
  color: #fff;
  box-shadow: 0 4px 14px rgba(0,0,0,0.08);
}
.gh-borrow   { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
.gh-library  { background: linear-gradient(135deg, #f6a623 0%, #f093fb 100%); }
.gh-open     { background: linear-gradient(135deg, #21c07e 0%, #1fa2ff 100%); }
.gh-other    { background: linear-gradient(135deg, #8b92a7 0%, #5b6485 100%); }

.group-left {
  display: flex;
  align-items: center;
  gap: 10px;
}
.group-emoji { font-size: 20px; }
.group-title {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.5px;
}
.group-tag {
  background: rgba(255,255,255,0.25);
  border: none;
  color: #fff;
  border-radius: 999px;
}

/* =========================================
   配置卡片网格
   ========================================= */
.config-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}

.config-card {
  background: #fff;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.05);
  border: 1px solid #edf0f7;
  position: relative;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(.4,0,.2,1);
}
.config-card::before {
  content: '';
  position: absolute;
  top: 0; left: 0;
  width: 4px; height: 0;
  transition: height 0.3s;
}
.config-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 28px rgba(102, 126, 234, 0.14);
  border-color: rgba(102, 126, 234, 0.3);
}
.config-card:hover::before { height: 100%; }

/* 卡片类型配色 */
.card-type-int::before     { background: linear-gradient(180deg, #667eea, #764ba2); }
.card-type-money::before   { background: linear-gradient(180deg, #f6a623, #ff6b6b); }
.card-type-text::before    { background: linear-gradient(180deg, #1fa2ff, #12d8fa); }
.card-type-time::before    { background: linear-gradient(180deg, #21c07e, #27e39c); }
.card-type-default::before { background: linear-gradient(180deg, #8b92a7, #5b6485); }

/* 卡片头部 */
.card-top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 12px;
}
.card-type-badge {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: #fff;
  font-size: 18px;
}
.card-type-int .card-type-badge     { background: linear-gradient(135deg, #667eea, #764ba2); }
.card-type-money .card-type-badge   { background: linear-gradient(135deg, #f6a623, #ff6b6b); }
.card-type-text .card-type-badge    { background: linear-gradient(135deg, #1fa2ff, #12d8fa); }
.card-type-time .card-type-badge    { background: linear-gradient(135deg, #21c07e, #27e39c); }
.card-type-default .card-type-badge { background: linear-gradient(135deg, #8b92a7, #5b6485); }

.card-key-wrap {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.card-key {
  font-family: 'JetBrains Mono', 'Courier New', monospace;
  font-size: 14px;
  font-weight: 700;
  color: #1f2937;
  word-break: break-all;
  line-height: 1.3;
}
.card-type-tag {
  align-self: flex-start;
  font-weight: 500;
}
.card-type-int .card-type-tag     { border-color: #667eea; color: #667eea; background: rgba(102,126,234,0.08); }
.card-type-money .card-type-tag   { border-color: #f6a623; color: #f6a623; background: rgba(246,166,35,0.1); }
.card-type-text .card-type-tag    { border-color: #1fa2ff; color: #1fa2ff; background: rgba(31,162,255,0.08); }
.card-type-time .card-type-tag    { border-color: #21c07e; color: #21c07e; background: rgba(33,192,126,0.08); }
.card-type-default .card-type-tag { border-color: #8b92a7; color: #8b92a7; background: rgba(139,146,167,0.1); }

/* 说明 */
.card-desc {
  font-size: 13px;
  color: #6b7280;
  line-height: 1.5;
  margin-bottom: 14px;
  min-height: 40px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* 当前值盒子 */
.card-value-box {
  background: linear-gradient(135deg, #f5f7ff 0%, #fafbff 100%);
  border-radius: 12px;
  padding: 12px 14px;
  margin-bottom: 12px;
  border: 1px dashed rgba(102, 126, 234, 0.25);
}
.value-label {
  font-size: 11px;
  color: #8b92a7;
  margin-bottom: 4px;
  letter-spacing: 0.5px;
}
.value-display {
  display: flex;
  align-items: baseline;
  gap: 4px;
}
.value-main {
  font-size: 22px;
  font-weight: 800;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
.card-type-money .value-main    { background: linear-gradient(135deg, #f6a623 0%, #ff6b6b 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }
.card-type-time .value-main     { background: linear-gradient(135deg, #21c07e 0%, #1fa2ff 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }
.card-type-text .value-main     { background: linear-gradient(135deg, #1fa2ff 0%, #12d8fa 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; font-size: 16px; }
.card-type-default .value-main  { background: linear-gradient(135deg, #8b92a7 0%, #5b6485 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }

.value-unit {
  font-size: 13px;
  color: #6b7280;
  font-weight: 600;
}

/* 进度条装饰 */
.card-progress {
  height: 6px;
  background: #f0f2f7;
  border-radius: 999px;
  overflow: hidden;
  margin-bottom: 14px;
}
.progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  transition: width 0.6s cubic-bezier(.4,0,.2,1);
}
.card-type-money .progress-fill   { background: linear-gradient(90deg, #f6a623, #ff6b6b); }
.card-type-time .progress-fill    { background: linear-gradient(90deg, #21c07e, #1fa2ff); }

/* 操作栏 */
.card-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-top: 4px;
  border-top: 1px solid #f0f2f7;
}
.btn-action {
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 8px;
  transition: all 0.2s;
}
.btn-action:hover { transform: scale(1.03); }
.btn-edit   { color: #667eea; }
.btn-delete { color: #ff6b6b; }
.divider-v {
  width: 1px;
  height: 14px;
  background: #e5e7eb;
  margin: 0 4px;
}

/* =========================================
   空状态
   ========================================= */
.empty-wrap {
  padding: 80px 20px;
  text-align: center;
  background: #fff;
  border-radius: 20px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.05);
}
.empty-emoji {
  font-size: 60px;
  margin-bottom: 16px;
  animation: bounce 2s infinite;
}
.empty-text {
  font-size: 15px;
  color: #6b7280;
  margin-bottom: 20px;
}
@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(-10px); }
}

/* =========================================
   对话框
   ========================================= */
.config-dialog :deep(.el-dialog) {
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0,0,0,0.2);
}
.config-dialog :deep(.el-dialog__header) {
  padding: 20px 24px;
  margin: 0;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
.config-dialog :deep(.el-dialog__title) {
  color: #fff;
  font-weight: 700;
  font-size: 17px;
}
.config-dialog :deep(.el-dialog__headerbtn .el-dialog__close) {
  color: rgba(255,255,255,0.85);
  font-size: 18px;
}

.dialog-inner {
  padding: 24px;
}

.tip-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  background: linear-gradient(135deg, #eef2ff 0%, #faf5ff 100%);
  color: #5b4dc2;
  border-radius: 12px;
  font-size: 13px;
  margin-bottom: 20px;
  border: 1px solid rgba(102,126,234,0.2);
}

.info-panel {
  background: #f8f9ff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 20px;
  border: 1px solid #eef0fa;
}
.info-row {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
  font-size: 13px;
}
.info-row:last-child { margin-bottom: 0; }
.info-label {
  min-width: 64px;
  color: #8b92a7;
  text-align: right;
}
.info-value {
  color: #1f2937;
  font-weight: 500;
  word-break: break-all;
}
.key-value {
  font-family: 'Courier New', monospace;
  font-weight: 700;
  color: #667eea;
  background: rgba(102,126,234,0.08);
  padding: 2px 8px;
  border-radius: 6px;
}

.config-form :deep(.el-form-item__label) {
  font-weight: 600;
  color: #374151;
}
.config-form :deep(.el-input__wrapper) {
  border-radius: 10px;
  padding: 4px 14px;
}
.config-form :deep(.el-input__wrapper:focus-within) {
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.22);
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px;
  background: #fafbff;
  border-top: 1px solid #edf0f7;
}
.btn-cancel {
  padding: 10px 22px;
  border-radius: 10px;
  font-weight: 500;
}
.btn-submit {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  padding: 10px 22px;
  border-radius: 10px;
  font-weight: 600;
  transition: transform 0.2s;
}
.btn-submit:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.3);
}

/* 删除确认按钮样式 */
:deep(.btn-danger-confirm) {
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%) !important;
  border: none !important;
}

/* =========================================
   响应式
   ========================================= */
@media (max-width: 768px) {
  .config-cards { grid-template-columns: 1fr; }
  .hero-right { width: 100%; }
  .search-box { width: 100%; }
  .hero-section { padding: 18px; }
  .hero-title { font-size: 18px; }
}
</style>