<template>
  <div class="book-container">
    <!-- 搜索区域 -->
    <div class="search-section">
      <div class="search-header">
        <div class="header-title-box">
          <el-icon class="search-icon"><Reading/></el-icon>
          <div>
            <span class="search-title">图书检索</span>
            <p class="search-subtitle">在书海中寻找你的下一本好书</p>
          </div>
        </div>
        <div class="view-toggle">
          <el-tooltip content="网格视图" placement="top">
            <button :class="['toggle-btn', viewMode==='grid'?'active':'']" @click="viewMode='grid'">
              <el-icon><Grid/></el-icon>
            </button>
          </el-tooltip>
          <el-tooltip content="列表视图" placement="top">
            <button :class="['toggle-btn', viewMode==='list'?'active':'']" @click="viewMode='list'">
              <el-icon><List/></el-icon>
            </button>
          </el-tooltip>
        </div>
      </div>
      <el-form :model="searchForm" class="search-form" @submit.prevent>
        <div class="search-grid">
          <el-form-item label="书名">
            <el-input v-model="searchForm.title" placeholder="输入书名关键词" clearable prefix-icon="Reading" @keyup.enter="handleSearch"/>
          </el-form-item>
          <el-form-item label="作者">
            <el-input v-model="searchForm.author" placeholder="输入作者名" clearable prefix-icon="User" @keyup.enter="handleSearch"/>
          </el-form-item>
          <el-form-item label="分类">
            <el-select v-model="searchForm.categoryId" placeholder="全部分类" clearable>
              <el-option v-for="cat in categoryList" :key="cat.id" :label="cat.name" :value="cat.id"/>
            </el-select>
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="searchForm.status" placeholder="全部状态" clearable>
              <el-option label="在架可借" :value="1"/>
              <el-option label="已借出" :value="0"/>
            </el-select>
          </el-form-item>
        </div>
        <div class="search-buttons">
          <el-button type="primary" class="btn-search" @click="handleSearch">
            <el-icon><Search/></el-icon> 搜索
          </el-button>
          <el-button class="btn-reset" @click="handleReset">
            <el-icon><Refresh/></el-icon> 重置
          </el-button>
        </div>
      </el-form>
    </div>

    <!-- 数据概览条 -->
    <div class="stats-bar">
      <div class="stat-item">
        <el-icon class="stat-icon stat-icon-total"><Collection/></el-icon>
        <span class="stat-label">馆藏总量</span>
        <span class="stat-num">{{ pagination.total }}</span>
      </div>
      <div class="stat-divider"></div>
      <div class="stat-item">
        <el-icon class="stat-icon stat-icon-avail"><CircleCheck/></el-icon>
        <span class="stat-label">当前页可借</span>
        <span class="stat-num">{{ stats.availableCount }}</span>
      </div>
      <div class="stat-divider"></div>
      <div class="stat-item">
        <el-icon class="stat-icon stat-icon-borrow"><Clock/></el-icon>
        <span class="stat-label">当前页借出</span>
        <span class="stat-num">{{ stats.borrowedCount }}</span>
      </div>
      <div class="stat-divider"></div>
      <div class="stat-item">
        <el-icon class="stat-icon stat-icon-cat"><FolderOpened/></el-icon>
        <span class="stat-label">分类数</span>
        <span class="stat-num">{{ categoryList.length }}</span>
      </div>
    </div>

    <!-- 工具栏 -->
    <div class="toolbar">
      <div class="toolbar-left">
        <span class="toolbar-title">馆藏图书</span>
        <span class="toolbar-count">{{ pagination.total }} 本</span>
      </div>
      <div style="display:flex;gap:10px;">
        <!-- 全局借阅（不限定某本书，需手动选书+选人） -->
        <el-button class="btn-borrow" v-permission="'borrow:borrow'" @click="openBorrowDialog()">
          <el-icon><Reading/></el-icon> 借阅图书
        </el-button>
        <el-button class="btn-import" v-permission="'book:add'" @click="openImportDialog">
          <el-icon><Upload/></el-icon> 批量导入
        </el-button>
        <el-button type="primary" class="btn-add" v-permission="'book:add'" @click="handleAdd">
          <el-icon><Plus/></el-icon> 新增图书
        </el-button>
      </div>
    </div>

    <!-- 网格视图 -->
    <div v-if="viewMode==='grid'" class="grid-view" v-loading="loading">
      <transition-group name="card-fade" tag="div" class="grid-wrapper">
        <div v-for="(book, idx) in tableData" :key="book.id" class="book-card" @click="handleView(book)">
          <div class="card-cover" :style="{ background: getCoverGradient(book.id || idx) }">
            <div class="cover-spine"></div>
            <div class="cover-content">
              <img v-if="book.coverImage" :src="book.coverImage" class="cover-img" @error="handleImgError(book)"/>
              <div v-else class="cover-placeholder">
                <el-icon class="placeholder-icon"><Reading/></el-icon>
                <span class="placeholder-title">{{ book.title }}</span>
              </div>
            </div>
          </div>
          <div class="card-body">
            <div class="card-top-row">
              <span class="tag-category">{{ book.categoryName || '未分类' }}</span>
              <span :class="['card-status', book.status===1?'st-ok':'st-out']">
                <span class="status-dot"></span>{{ book.status===1 ? '可借' : '已借出' }}
              </span>
            </div>
            <h3 class="book-title" :title="book.title">{{ book.title }}</h3>
            <p class="book-author"><el-icon><EditPen/></el-icon>{{ book.author || '佚名' }}</p>
            <div class="book-meta">
              <span class="meta-item" v-if="book.publisher"><el-icon><OfficeBuilding/></el-icon>{{ book.publisher }}</span>
              <span class="meta-item" v-if="book.price"><el-icon><Coin/></el-icon>¥{{ book.price }}</span>
            </div>
            <div class="stock-section">
              <div class="stock-bar">
                <div class="stock-bar-fill" :style="{ width: getStockPercent(book) + '%' }"></div>
              </div>
              <span class="stock-text">库存 <b>{{ book.availableQuantity || 0 }}</b>/{{ book.totalQuantity || 0 }}</span>
            </div>
            <div class="card-actions" @click.stop>
              <button class="action-btn detail" @click="handleView(book)"><el-icon><View/></el-icon>详情</button>
              <button class="action-btn edit" v-permission="'book:edit'" @click="handleEdit(book)"><el-icon><Edit/></el-icon>编辑</button>
              <button class="action-btn delete" v-permission="'book:delete'" @click="handleDelete(book)"><el-icon><Delete/></el-icon></button>
            </div>
          </div>
        </div>
      </transition-group>
      <el-empty v-if="tableData.length===0 && !loading" description="暂无图书，点击右上角添加吧"/>
    </div>

    <!-- 列表视图 -->
    <div v-else class="list-view" v-loading="loading">
      <transition-group name="card-fade" tag="div" class="list-wrapper">
        <div v-for="(book, idx) in tableData" :key="book.id" class="list-item" @click="handleView(book)">
          <div class="list-cover" :style="{ background: getCoverGradient(book.id || idx) }">
            <img v-if="book.coverImage" :src="book.coverImage" class="list-cover-img" @error="handleImgError(book)"/>
            <el-icon v-else class="list-cover-icon"><Reading/></el-icon>
          </div>
          <div class="list-info">
            <div class="list-info-top">
              <h3 class="list-title">{{ book.title }}</h3>
              <span :class="['list-status', book.status===1?'ls-ok':'ls-out']">
                {{ book.status===1 ? '在架可借' : '已借出' }}
              </span>
            </div>
            <div class="list-meta-row">
              <span class="list-meta"><el-icon><EditPen/></el-icon>{{ book.author || '佚名' }}</span>
              <span class="list-meta" v-if="book.publisher"><el-icon><OfficeBuilding/></el-icon>{{ book.publisher }}</span>
              <span class="list-meta"><el-icon><CollectionTag/></el-icon>{{ book.categoryName || '未分类' }}</span>
              <span class="list-meta" v-if="book.callNumber" style="color:#2D5F4E;font-weight:600;">
                <el-icon><Aim/></el-icon>{{ book.callNumber }}
              </span>
              <span class="list-meta" v-if="book.isbn"><el-icon><Box/></el-icon>ISBN: {{ book.isbn }}</span>
              <span class="list-meta" v-if="book.price"><el-icon><Coin/></el-icon>¥{{ book.price }}</span>
              <span class="list-meta" v-if="book.location"><el-icon><Location/></el-icon>{{ book.location }}</span>
            </div>
            <div class="list-stock-row">
              <div class="stock-bar sm">
                <div class="stock-bar-fill" :style="{ width: getStockPercent(book) + '%' }"></div>
              </div>
              <span class="list-stock-text">可借 <b>{{ book.availableQuantity || 0 }}</b>/{{ book.totalQuantity || 0 }}</span>
            </div>
          </div>
          <div class="list-actions" @click.stop>
            <button class="action-btn detail" @click="handleView(book)"><el-icon><View/></el-icon>详情</button>
            <button class="action-btn edit" v-permission="'book:edit'" @click="handleEdit(book)"><el-icon><Edit/></el-icon>编辑</button>
            <button class="action-btn delete" v-permission="'book:delete'" @click="handleDelete(book)"><el-icon><Delete/></el-icon></button>
          </div>
        </div>
      </transition-group>
      <el-empty v-if="tableData.length===0 && !loading" description="暂无图书，点击右上角添加吧"/>
    </div>

    <!-- 分页 -->
    <div class="pagination-wrapper">
      <el-pagination
          v-model:current-page="pagination.current"
          v-model:page-size="pagination.size"
          :total="pagination.total"
          :page-sizes="[12, 24, 48, 96]"
          layout="total,sizes,prev,pager,next,jumper"
          background
          @size-change="handleSizeChange"
          @current-change="loadData"
      />
    </div>

    <!-- ========== 图书详情弹窗（固定居中） ========== -->
    <el-dialog v-model="detailVisible" width="1080px" class="detail-dialog" :with-header="false"
               align-center append-to-body modal-class="book-detail-modal">
      <div v-if="currentBook" class="detail-root">
        <!-- 标题栏 -->
        <div class="detail-header">
          <div class="dh-left">
            <div class="dh-badge"><el-icon><Reading/></el-icon></div>
            <div class="dh-titles">
              <span class="dh-title">图书详情</span>
              <span class="dh-subtitle">Book Detail</span>
            </div>
          </div>
          <div class="dh-close" @click="detailVisible=false">
            <el-icon><Close/></el-icon>
          </div>
        </div>

        <!-- 三栏内容 -->
        <div class="detail-body">
          <!-- 左栏：书名 + 封面 -->
          <div class="detail-col-left">
            <div class="detail-title-section">
              <h1 class="detail-book-title">{{ currentBook.title }}</h1>
              <p class="detail-book-author">
                <el-icon><EditPen/></el-icon>
                {{ currentBook.author || '佚名' }}
              </p>
            </div>
            <div class="cover-stage">
              <div class="detail-cover" :style="{ background: getCoverGradient(currentBook.id || 0) }">
                <img v-if="currentBook.coverImage" :src="currentBook.coverImage" class="detail-cover-img" @error="handleImgError(currentBook)"/>
                <div v-else class="detail-cover-ph">
                  <el-icon><Reading/></el-icon>
                  <span>{{ currentBook.title }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 中栏 -->
          <div class="detail-col-center">
            <!-- 图书信息 -->
            <div class="detail-block">
              <div class="block-header">
                <span class="block-num">01</span>
                <span class="block-title">图书信息</span>
                <div class="block-line"></div>
              </div>
              <div class="info-grid">
                <div class="info-cell">
                  <span class="info-key">ISBN</span>
                  <span class="info-val">{{ currentBook.isbn || '—' }}</span>
                </div>
                <div class="info-cell">
                  <span class="info-key">索书号</span>
                  <span class="info-val" style="color:#2D5F4E;font-weight:700;">{{ currentBook.callNumber || '—' }}</span>
                </div>
                <div class="info-cell">
                  <span class="info-key">作者</span>
                  <span class="info-val">{{ currentBook.author || '佚名' }}</span>
                </div>
                <div class="info-cell">
                  <span class="info-key">出版社</span>
                  <span class="info-val">{{ currentBook.publisher || '—' }}</span>
                </div>
                <div class="info-cell">
                  <span class="info-key">出版日期</span>
                  <span class="info-val">{{ currentBook.publishDate || '—' }}</span>
                </div>
                <div class="info-cell">
                  <span class="info-key">分类</span>
                  <span class="info-val"><span class="info-cat-tag">{{ currentBook.categoryName || '未分类' }}</span></span>
                </div>
                <div class="info-cell">
                  <span class="info-key">状态</span>
                  <span class="info-val">
                    <span :class="['info-status-tag', currentBook.status===1?'ist-ok':'ist-out']">
                      {{ currentBook.status===1 ? '在架可借' : '已借出' }}
                    </span>
                  </span>
                </div>
                <div class="info-cell">
                  <span class="info-key">定价</span>
                  <span class="info-val price">¥{{ currentBook.price || '0.00' }}</span>
                </div>
                <div class="info-cell">
                  <span class="info-key">库存</span>
                  <span class="info-val">
                    <b class="stock-num">{{ currentBook.availableQuantity || 0 }}</b>
                    <span class="stock-sep">/</span>
                    <span class="stock-total">{{ currentBook.totalQuantity || 0 }}</span>
                    <span class="stock-unit">本</span>
                  </span>
                </div>
                <div class="info-cell" v-if="currentBook.location">
                  <span class="info-key">位置</span>
                  <span class="info-val">{{ currentBook.location }}</span>
                </div>
              </div>
            </div>

            <!-- 内容简介 -->
            <div class="detail-block">
              <div class="block-header">
                <span class="block-num">02</span>
                <span class="block-title">内容简介</span>
                <div class="block-line"></div>
              </div>
              <div class="desc-body">
                <p class="desc-text">{{ currentBook.description || '暂无简介' }}</p>
              </div>
            </div>
          </div>

          <!-- 右栏：目录 -->
          <!-- 右栏：目录（★ 改为条件渲染，有数据时显示，无数据时显示占位）-->
          <div class="detail-col-right">
            <div class="detail-block">
              <div class="block-header">
                <span class="block-num">03</span>
                <span class="block-title">目录</span>
                <div class="block-line"></div>
              </div>
              <!-- ★ 有目录：按行渲染章节列表 -->
              <div v-if="currentBook.toc && currentBook.toc.trim()" class="toc-body">
                <ul class="toc-list">
                  <li v-for="(line, i) in currentBook.toc.split('\n').filter(l=>l.trim())" :key="i" class="toc-item">
                    <span class="toc-line-num">{{ i + 1 }}</span>
                    <span class="toc-line-text">{{ line }}</span>
                  </li>
                </ul>
              </div>
              <!-- 无目录：保持原占位 -->
              <div v-else class="toc-empty">
                <el-icon class="toc-empty-icon"><Reading/></el-icon>
                <p class="toc-empty-text">目录信息暂未补充</p>
              </div>
            </div>
          </div>
        </div>

        <!-- 底部操作 -->
        <div class="detail-footer">
          <el-button @click="detailVisible=false" class="detail-btn-close">关闭</el-button>
          <!-- 借阅本书：只有当前书状态是"可借"(status=1) + 拥有 borrow:borrow 权限才显示 -->
          <template v-if="currentBook.status===1">
            <el-button type="primary" plain
                       v-permission="'borrow:borrow'"
                       @click="openBorrowDialog(currentBook)"
                       class="detail-btn-borrow">
              <el-icon><Connection/></el-icon> 借阅本书
            </el-button>
          </template>
          <el-button type="primary" v-permission="'book:edit'" @click="handleEdit(currentBook); detailVisible=false" class="detail-btn-edit">
            <el-icon><Edit/></el-icon> 编辑此书
          </el-button>
        </div>
      </div>
    </el-dialog>

    <!-- ========== 借阅弹窗（全局借阅 / 借阅本书 复用）========== -->
    <el-dialog
        v-model="borrowVisible" title="借阅登记" width="760px"
        :close-on-click-modal="false" class="borrow-dialog"
        align-center append-to-body modal-class="borrow-modal" destroy-on-close
        @close="resetBorrowForm">
      <div class="borrow-form-wrap">
        <!-- 左：表单 -->
        <div class="borrow-form-left">
          <el-form
              ref="borrowFormRef"
              :model="borrowForm"
              :rules="borrowRules"
              label-width="84px" label-position="right">

            <!-- 借阅图书：若从详情页进入(lockedBook=true)则禁用选择 -->
            <el-form-item label="借阅图书" prop="bookId">
              <el-select
                  v-model="borrowForm.bookId"
                  filterable remote reserve-keyword
                  :remote-method="searchBooks"
                  :loading="bookSearchLoading"
                  :disabled="borrowForm.lockedBook"
                  placeholder="请搜索图书（输入书名 / ISBN）"
                  style="width:100%;">
                <el-option
                    v-for="bk in bookSearchOptions"
                    :key="bk.id"
                    :label="bk.title"
                    :value="bk.id"
                    :disabled="bk.status !== 1">
                  <div style="display:flex;flex-direction:column;gap:2px;">
                    <div style="font-weight:600;font-size:13px;color:#1A1A2E;">
                      {{ bk.title }}
                      <span v-if="bk.status!==1" style="color:#E07A5F;font-size:11px;margin-left:6px;">
                        （{{ bk.status===0 ? '不可借' : (bk.status===2 ? '已下架' : '不可借') }}）
                      </span>
                    </div>
                    <div style="font-size:11px;color:#9B9388;display:flex;gap:10px;flex-wrap:wrap;">
                      <span>作者：{{ bk.author || '佚名' }}</span>
                      <span v-if="bk.isbn">ISBN: {{ bk.isbn }}</span>
                      <span>库存：
                        <b :style="{color: (bk.availableQuantity>0?'#40916c':'#E07A5F')}">{{ bk.availableQuantity || 0 }}</b>
                        /{{ bk.totalQuantity || 0 }}
                      </span>
                    </div>
                  </div>
                </el-option>
                <template #empty>
                  <div v-if="bookSearchKeyword" style="text-align:center;color:#9B9388;padding:10px 0;">
                    未找到与"{{ bookSearchKeyword }}"相关的图书
                  </div>
                </template>
              </el-select>
              <div v-if="borrowForm.lockedBook" class="form-hint-tip">
                <el-icon><InfoFilled/></el-icon>从详情页发起，只能借阅这本书
              </div>
            </el-form-item>

            <!-- 借阅人：拥有 borrow:audit 权限才显示并可选，否则隐藏（默认当前用户） -->
            <el-form-item label="借阅人" prop="userId" v-if="canSelectBorrower">
              <el-select
                  v-model="borrowForm.userId"
                  filterable remote reserve-keyword
                  :remote-method="searchUsers"
                  :loading="userSearchLoading"
                  placeholder="请选择借阅人（搜索用户名 / 昵称）"
                  style="width:100%;">
                <el-option
                    v-for="u in userSearchOptions"
                    :key="u.id"
                    :label="(u.nickName ? u.nickName+' · ':'') + u.username"
                    :value="u.id"
                    :disabled="u.status===0">
                  <div style="display:flex;align-items:center;gap:8px;">
                    <el-avatar :size="28" :src="u.avatar">{{ (u.nickName||u.username||'U').charAt(0) }}</el-avatar>
                    <div style="display:flex;flex-direction:column;">
                      <span style="font-weight:600;font-size:13px;color:#1A1A2E;">
                        {{ u.nickName || u.username }}
                        <span v-if="u.status===0" style="color:#E07A5F;font-size:11px;margin-left:6px;">（已禁用）</span>
                      </span>
                      <span style="font-size:11px;color:#9B9388;">账号：{{ u.username }}</span>
                    </div>
                  </div>
                </el-option>
              </el-select>
              <div class="form-hint-tip">
                <el-icon><InfoFilled/></el-icon>拥有代借权限，可替其他读者办理借阅
              </div>
            </el-form-item>
            <div v-else class="borrow-self-tip">
              <el-avatar :size="26" :src="userStore.userInfo?.avatar">
                {{ (currentUserName).charAt(0) }}
              </el-avatar>
              <span style="margin-left:8px;">
                借阅人：<b>{{ currentUserName }}</b>（当前登录用户）
                <span style="color:#9B9388;font-size:12px;margin-left:6px;">@{{ userStore.userInfo?.username }}</span>
              </span>
            </div>

            <div class="borrow-dates-row">
              <!-- 借阅日期 -->
              <el-form-item label="借阅日期" prop="borrowDate" style="flex:1;min-width:0;">
                <el-date-picker
                    v-model="borrowForm.borrowDate"
                    type="date" placeholder="留空=今天"
                    value-format="YYYY-MM-DD"
                    :disabled-date="(d)=>d > new Date()"
                    style="width:100%;"/>
              </el-form-item>
              <!-- 应还日期 -->
              <el-form-item label="应还日期" prop="dueDate" style="flex:1;min-width:0;">
                <el-date-picker
                    v-model="borrowForm.dueDate"
                    type="date"
                    :placeholder="'留空=借阅日+'+ sysConfig.maxBorrowDays +'天'"
                    value-format="YYYY-MM-DD"
                    :disabled-date="(d)=>{
                      if(borrowForm.borrowDate){ return d < new Date(borrowForm.borrowDate); }
                      return false;
                    }"
                    style="width:100%;"/>
              </el-form-item>
            </div>
            <div class="form-tip-line">
              <el-icon><Calendar/></el-icon>
              <span>借期：</span>
              <b>{{ borrowDurationDays }}</b>
              <span> 天</span>
              <span v-if="exceedMaxBorrowDays" class="tip-warn">
                （超出系统最大借期 {{ sysConfig.maxBorrowDays }} 天，将进入申请审核）
              </span>
              <span v-else-if="canSelectBorrower && borrowDurationDays>0" class="tip-ok">
                （管理员代借不受上限限制）
              </span>
            </div>

            <!-- 借阅类型 -->
            <el-form-item label="借阅类型" prop="borrowType">
              <el-select
                  v-model="borrowForm.borrowType"
                  placeholder="留空=后端按角色自动判断"
                  clearable style="width:100%;">
                <el-option label="读者借阅（按规则直接借阅 / 进入申请）" value="READER" />
                <el-option label="管理员代借（不受借阅限制，直接借阅成功）" value="LIBRARIAN" />
              </el-select>
              <div class="form-hint-tip">
                <el-icon><InfoFilled/></el-icon>留空时：当前登录人有 borrow:audit 权限=管理员代借；否则=读者借阅
              </div>
            </el-form-item>

            <el-form-item label="备注">
              <el-input v-model="borrowForm.remark" type="textarea" :rows="2" maxlength="200" show-word-limit placeholder="选填，200字以内"/>
            </el-form-item>
          </el-form>

          <!-- 规则提示 -->
          <el-alert v-if="canSelectBorrower" type="success" :closable="false" show-icon class="borrow-alert"
                    title="管理员代借不受借阅配置限制，将直接借阅成功"
                    :description="'借阅日期留空 = 今天；应还日期留空 = 借阅日起 '+ sysConfig.maxBorrowDays +' 天；单读者上限 '+ sysConfig.maxBorrowCount +' 本，逾期罚款 ¥'+ sysConfig.finePerDay +'/天，最多续借 '+ sysConfig.maxRenewCount +' 次（每次+15天）'"/>
          <el-alert v-else type="info" :closable="false" show-icon class="borrow-alert"
                    title="符合条件直接借阅，不符合将进入申请，等待管理员审核"
                    :description="'直接借阅条件：单用户同时借阅 ≤ '+ sysConfig.maxBorrowCount +' 本 + 借期 ≤ '+ sysConfig.maxBorrowDays +' 天。逾期罚款 ¥'+ sysConfig.finePerDay +'/天，在借中可续借 '+ sysConfig.maxRenewCount +' 次（每次延长15天）'"/>
        </div>

        <!-- 右：信息摘要卡 -->
        <div class="borrow-summary-card">
          <!-- 图书摘要 -->
          <div class="summary-block">
            <div class="summary-title"><el-icon><Reading/></el-icon>图书信息</div>
            <div v-if="selectedBook" class="summary-book">
              <el-image class="summary-cover"
                        :src="selectedBook.coverImage"
                        :preview-src-list="[selectedBook.coverImage]"
                        fit="cover">
                <template #error>
                  <div class="cover-empty">暂无封面</div>
                </template>
              </el-image>
              <div class="summary-book-meta">
                <div class="book-name">{{ selectedBook.title }}</div>
                <div class="meta-line">
                  <span class="meta-label">作者</span>
                  <span>{{ selectedBook.author || '佚名' }}</span>
                </div>
                <div class="meta-line">
                  <span class="meta-label">分类</span>
                  <span>{{ selectedBook.categoryName || '未分类' }}</span>
                </div>
                <div class="meta-line" v-if="selectedBook.isbn">
                  <span class="meta-label">ISBN</span>
                  <span>{{ selectedBook.isbn }}</span>
                </div>
                <div class="meta-line" v-if="selectedBook.callNumber">
                  <span class="meta-label">索书号</span>
                  <span>{{ selectedBook.callNumber }}</span>
                </div>
                <div class="meta-line" v-if="selectedBook.location">
                  <span class="meta-label">馆藏位置</span>
                  <span>{{ selectedBook.location }}</span>
                </div>
                <div class="meta-line">
                  <span class="meta-label">可借</span>
                  <b :style="{color:(selectedBook.availableQuantity>0?'#40916c':'#E07A5F')}">
                    {{ selectedBook.availableQuantity || 0 }}
                  </b>
                  <span style="color:#9B9388;"> / {{ selectedBook.totalQuantity || 0 }} 本</span>
                </div>
              </div>
            </div>
            <el-empty v-else description="请先选择图书" :image-size="64"/>
          </div>

          <!-- 借阅人摘要 -->
          <div class="summary-block">
            <div class="summary-title"><el-icon><User/></el-icon>借阅人</div>
            <div v-if="selectedUser" class="summary-user">
              <el-avatar :size="44" :src="selectedUser.avatar">{{ (selectedUser.nickName||selectedUser.username||'U').charAt(0) }}</el-avatar>
              <div class="summary-user-meta">
                <div class="user-name">{{ selectedUser.nickName || selectedUser.username }}</div>
                <div class="user-acct">@{{ selectedUser.username }}</div>
                <div class="user-stat">
                  <span class="stat-item"><b>{{ borrowingCountNow }}</b> / {{ sysConfig.maxBorrowCount }}</span>
                  <span class="stat-label">未归还 / 上限</span>
                </div>
                <el-progress
                    :percentage="Math.min(100, Math.round(borrowingCountNow * 100 / sysConfig.maxBorrowCount))"
                    :color="borrowCountColor"
                    :stroke-width="6"
                    style="margin-top:6px;"/>
              </div>
            </div>
            <el-empty v-else description="请先选择借阅人" :image-size="64"/>
          </div>
        </div>
      </div>

      <template #footer>
        <el-button @click="borrowVisible=false" class="dialog-cancel-btn">取消</el-button>
        <el-button type="primary" :loading="borrowSubmitting" @click="submitBorrow" class="borrow-submit-btn">
          <el-icon><Connection/></el-icon> 确认借阅
        </el-button>
      </template>
    </el-dialog>

    <!-- ========== 新增/编辑对话框 ========== -->
    <el-dialog
        v-model="dialogVisible" :title="dialogTitle" width="880px"
        :close-on-click-modal="false" class="book-dialog"
        align-center append-to-body modal-class="book-form-modal"
        @close="handleDialogClose">
      <div class="dialog-body">
        <!-- 左栏：封面上传区 -->
        <div class="form-left">
          <div class="cover-upload-card">
            <div class="cover-upload-title">
              <el-icon><Picture/></el-icon>
              <span>图书封面</span>
            </div>
            <div class="cover-upload-wrap">
              <div :class="['cover-upload-area', !canUpload ? 'is-disabled' : '']"
                   @click="triggerSelectCover">
                <img v-if="coverPreviewUrl" :src="coverPreviewUrl" class="cover-preview-img"/>
                <div v-if="coverUploading" class="cover-upload-loading">
                  <el-icon class="is-loading" :size="32"><Loading/></el-icon>
                  <span>上传中...</span>
                </div>
                <div v-if="!coverUploading && coverPreviewUrl" class="cover-upload-mask">
                  <el-icon class="mask-camera"><Camera/></el-icon>
                  <span class="mask-text">更换封面</span>
                </div>
                <div v-if="!coverPreviewUrl && !coverUploading" class="cover-empty-placeholder">
                  <el-icon class="empty-icon"><Reading/></el-icon>
                  <span class="empty-text">{{ canUpload ? '点击选择封面' : '请先填写ISBN' }}</span>
                  <span class="empty-hint">JPG · PNG · GIF · WEBP</span>
                </div>
              </div>
              <input
                  ref="coverFileInputRef"
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  style="display:none"
                  @change="onCoverFileSelected"/>
            </div>
            <el-progress
                v-if="coverUploading"
                :percentage="coverUploadPercent"
                :stroke-width="4"
                class="cover-progress"
                status="success"/>
            <div v-if="coverPreviewUrl && !coverUploading" class="cover-remove-btn" @click.stop="handleRemoveCover">
              <el-icon><Delete/></el-icon> 移除封面
            </div>
          </div>
        </div>

        <!-- 右栏：表单字段 -->
        <div class="form-right">
          <el-form ref="formRef" :model="formData" :rules="formRules" label-width="76px" class="book-form">
            <!-- 分组1：基本信息 -->
            <div class="form-group">
              <div class="form-group-header">
                <span class="fg-num">01</span>
                <span class="fg-label">基本信息</span>
                <div class="fg-line"></div>
              </div>
              <div class="form-group-body">
                <el-row :gutter="16">
                  <el-col :span="12">
                    <el-form-item label="书名" prop="title">
                      <el-input v-model="formData.title" placeholder="请输入书名"/>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="ISBN" prop="isbn">
                      <el-input v-model="formData.isbn" placeholder="请输入ISBN" @change="handleIsbnChange"/>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="作者" prop="author">
                      <el-input v-model="formData.author" placeholder="请输入作者"/>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="分类" prop="categoryId">
                      <el-select v-model="formData.categoryId" placeholder="请选择分类" style="width:100%">
                        <el-option v-for="cat in categoryList" :key="cat.id" :label="cat.name" :value="cat.id"/>
                      </el-select>
                    </el-form-item>
                  </el-col>
                </el-row>
              </div>
            </div>

            <!-- 分组2：出版信息 -->
            <div class="form-group">
              <div class="form-group-header">
                <span class="fg-num">02</span>
                <span class="fg-label">出版信息</span>
                <div class="fg-line"></div>
              </div>
              <div class="form-group-body">
                <el-row :gutter="16">
                  <el-col :span="12">
                    <el-form-item label="出版社">
                      <el-input v-model="formData.publisher" placeholder="请输入出版社"/>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="出版日期">
                      <el-date-picker v-model="formData.publishDate" type="date"
                                      placeholder="选择日期" style="width:100%" value-format="YYYY-MM-DD"/>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="定价">
                      <el-input-number v-model="formData.price" :min="0" :precision="2"
                                       :step="1" style="width:100%"/>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="索书号">
                      <el-input v-model="formData.callNumber" placeholder="如 I247.5/123" maxlength="50" show-word-limit/>
                    </el-form-item>
                  </el-col>
                </el-row>
              </div>
            </div>

            <!-- 分组3：库存状态 -->
            <div class="form-group">
              <div class="form-group-header">
                <span class="fg-num">03</span>
                <span class="fg-label">库存与状态</span>
                <div class="fg-line"></div>
              </div>
              <div class="form-group-body">
                <el-row :gutter="16">
                  <el-col :span="12">
                    <el-form-item label="总数量">
                      <el-input-number v-model="formData.totalQuantity" :min="0"
                                       :step="1" style="width:100%" @change="syncAvailableMax"/>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="可借数量">
                      <el-input-number v-model="formData.availableQuantity" :min="0"
                                       :max="formData.totalQuantity || 9999" :step="1" style="width:100%"/>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="状态">
                      <el-radio-group v-model="formData.status">
                        <el-radio :value="1">在架可借</el-radio>
                        <el-radio :value="0">已借出</el-radio>
                      </el-radio-group>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="馆藏位置">
                      <el-input v-model="formData.location" placeholder="如 A区-3层-12架"/>
                    </el-form-item>
                  </el-col>
                </el-row>
              </div>
            </div>

            <!-- 分组4：简介 -->
            <div class="form-group">
              <div class="form-group-header">
                <span class="fg-num">04</span>
                <span class="fg-label">内容简介</span>
                <div class="fg-line"></div>
              </div>
              <div class="form-group-body">
                <el-form-item label-width="0">
                  <el-input v-model="formData.description" type="textarea"
                            :rows="4" placeholder="请输入图书简介..." resize="none" style="width:100%"/>
                </el-form-item>
              </div>
            </div>

            <div class="form-group">
              <div class="form-group-header">
                <span class="fg-num">05</span>
                <span class="fg-label">目录</span>
                <div class="fg-line"></div>
              </div>
              <div class="form-group-body">
                <el-row :gutter="16">
                  <el-col :span="24">
                    <el-form-item label-width="0">
                      <el-input v-model="formData.toc" type="textarea"
                                :rows="6"
                                placeholder="图书目录，每行一章，如：&#10;第一章 疯狂年代&#10;第二章 寂静的春天"
                                resize="vertical" style="width:100%"/>
                      <div style="font-size:11px;color:#A89F90;margin-top:-10px;">
                        建议每行一章，导入模板中的目录列同理按行填写
                      </div>
                    </el-form-item>
                  </el-col>
                </el-row>
              </div>
            </div>
          </el-form>
        </div>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible=false" class="dialog-cancel-btn">取消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="handleSubmit">
            <el-icon><Check/></el-icon> 确定保存
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- ========== 批量导入对话框 ========== -->
    <el-dialog
        v-model="importVisible" width="720px" class="import-dialog"
        :with-header="false" :close-on-click-modal="false"
        align-center append-to-body modal-class="book-import-modal"
        @close="clearImportState">
      <div class="import-root">
        <!-- 标题栏 -->
        <div class="import-header">
          <div class="ih-left">
            <div class="ih-badge"><el-icon><Upload/></el-icon></div>
            <div class="ih-titles">
              <span class="ih-title">批量导入</span>
              <span class="ih-subtitle">Batch Import</span>
            </div>
          </div>
          <div class="ih-close" @click="importVisible=false">
            <el-icon><Close/></el-icon>
          </div>
        </div>

        <!-- 内容区 -->
        <div class="import-body">
          <!-- 类型选择卡片 -->
          <div class="import-type-cards">
            <div :class="['type-card', importTab==='book'?'active':'']" @click="importTab='book'; clearImportState()">
              <div class="type-card-icon book-icon"><el-icon :size="22"><DocumentChecked/></el-icon></div>
              <div class="type-card-text">
                <span class="type-card-title">图书数据</span>
                <span class="type-card-desc">Excel 文件 (.xlsx)</span>
              </div>
              <el-icon v-if="importTab==='book'" class="type-card-check"><CircleCheck/></el-icon>
            </div>
            <div :class="['type-card', importTab==='cover'?'active':'']" @click="importTab='cover'; clearImportState()">
              <div class="type-card-icon cover-icon"><el-icon :size="22"><Picture/></el-icon></div>
              <div class="type-card-text">
                <span class="type-card-title">图书封面</span>
                <span class="type-card-desc">ZIP 压缩包</span>
              </div>
              <el-icon v-if="importTab==='cover'" class="type-card-check"><CircleCheck/></el-icon>
            </div>
          </div>

          <!-- 说明区 -->
          <div class="import-desc-box">
            <el-icon class="desc-icon"><InfoFilled/></el-icon>
            <div class="desc-content">
              <template v-if="importTab==='book'">
                <b>图书数据导入</b>
                <small>支持 .xlsx / .xls 格式</small>
                <p>列顺序：书名*、ISBN*、作者、出版社、出版日期、分类名称*、索书号、定价、馆藏数量、馆藏位置、简介、目录</p>
              </template>
              <template v-else>
                <b>图书封面导入</b>
                <small>支持 jpg / png / gif / webp，单图 ≤ 5MB</small>
                <p>上传 ZIP 压缩包，内部图片以 <code>ISBN.扩展名</code> 命名（如 9787536692930.jpg）</p>
              </template>
            </div>
            <!-- 下载模板按钮仅图书数据 tab 显示 -->
            <el-button v-if="importTab==='book'" link type="primary" class="desc-download-btn" @click="handleDownloadTemplate">
              <el-icon><Download/></el-icon> 下载模板
            </el-button>
          </div>

          <!-- 模式切换 -->
          <div class="import-mode-row">
            <span class="mode-label">导入模式</span>
            <el-radio-group v-model="importMode" size="small">
              <el-radio-button value="async">异步（大规模推荐）</el-radio-button>
              <el-radio-button value="sync">同步（≤20 条）</el-radio-button>
            </el-radio-group>
          </div>

          <!-- 文件选择区 -->
          <div class="file-drop-zone" @click="triggerSelectImportFile">
            <input
                ref="importFileInputRef"
                type="file"
                :accept="importTab==='book' ? '.xlsx,.xls' : '.zip'"
                style="display:none"
                @change="onImportFileSelected"/>
            <template v-if="!importFile">
              <div class="file-empty-icon"><el-icon :size="36"><Upload/></el-icon></div>
              <div class="file-empty-title">点击选择 {{ importTab==='book' ? 'Excel 文件' : 'ZIP 压缩包' }}</div>
              <div class="file-empty-hint">{{ importTab==='book' ? '单次最多 2000 行' : '最多 2000 张封面' }}</div>
            </template>
            <template v-else>
              <div class="file-selected-info">
                <el-icon class="file-selected-icon" :size="24">
                  <component :is="importTab==='book' ? 'Document' : 'Files'"/>
                </el-icon>
                <span class="file-selected-name">{{ importFileName }}</span>
                <span class="file-selected-size">{{ formatFileSize(importFile.size) }}</span>
                <el-button type="danger" plain size="small" circle @click.stop="importFile=null;importFileName=''">
                  <el-icon><Delete/></el-icon>
                </el-button>
              </div>
            </template>
          </div>

          <!-- 进度区 -->
          <div v-if="currentTaskId || progressInfo.progress>0" class="progress-section">
            <div class="progress-top">
              <span class="progress-status">
                <el-icon v-if="progressInfo.isRunning && progressInfo.status===0" class="is-loading" style="color:#9D8180;"><Loading/></el-icon>
                <el-icon v-else-if="progressInfo.isRunning" class="is-loading" style="color:#3A7B6A;"><Loading/></el-icon>
                <el-icon v-else-if="progressInfo.status===2 && progressInfo.failItems===0" style="color:#52B788;"><CircleCheck/></el-icon>
                <el-icon v-else-if="progressInfo.status===4" style="color:#E07A5F;"><CircleClose/></el-icon>
                <el-icon v-else style="color:#E07A5F;"><Warning/></el-icon>
                {{ progressStatusText }}
              </span>
              <span v-if="progressInfo.taskType" class="progress-task-type">{{ taskTypeText }}</span>
              <div class="progress-counts">
                <span class="pc-ok">成功 {{ progressInfo.successItems }}</span>
                <span class="pc-err">失败 {{ progressInfo.failItems }}</span>
                <span v-if="progressInfo.totalItems>0" class="pc-total">总数 {{ progressInfo.totalItems }}</span>
              </div>
            </div>
            <el-progress
                :percentage="progressInfo.progress"
                :status="progressInfo.isRunning ? '' : progressInfo.status===4 ? 'exception' : progressInfo.failItems===0 ? 'success' : 'warning'"
                :stroke-width="8"
                :show-text="true"/>
            <div v-if="progressInfo.startTime || progressInfo.endTime" class="progress-time">
              <span v-if="progressInfo.startTime"><el-icon><Clock/></el-icon>开始 {{ formatTime(progressInfo.startTime) }}</span>
              <span v-if="progressInfo.endTime"><el-icon><CircleCheck/></el-icon>完成 {{ formatTime(progressInfo.endTime) }}</span>
              <span v-if="progressInfo.startTime && progressInfo.endTime" class="pt-dur">耗时 {{ formatDuration(progressInfo.startTime, progressInfo.endTime) }}</span>
              <span v-else-if="progressInfo.startTime && progressInfo.isRunning" class="pt-dur">已用 {{ formatDuration(progressInfo.startTime, Date.now()) }}</span>
            </div>
            <div v-if="progressInfo.errorMessage" class="progress-error">
              <el-icon><Warning/></el-icon>{{ progressInfo.errorMessage }}
            </div>
            <div v-if="!progressInfo.isRunning && progressInfo.errors && progressInfo.errors.length>0" class="fail-detail">
              <div class="fail-detail-title">失败明细（共 {{ progressInfo.errors.length }} 条）</div>
              <el-table :data="progressInfo.errors.slice(0, 100)" size="small" stripe max-height="200">
                <el-table-column prop="identifier" label="标识" width="200"/>
                <el-table-column prop="reason" label="失败原因"/>
              </el-table>
            </div>
          </div>
        </div>

        <!-- 底部操作 -->
        <div class="import-footer">
          <el-button @click="importVisible=false" class="dialog-cancel-btn">关闭</el-button>
          <el-button type="primary"
                     :disabled="!importFile || importRunning"
                     :loading="importRunning"
                     @click="handleStartImport"
                     class="import-start-btn">
            <el-icon v-if="!importRunning"><Upload/></el-icon>
            {{ importRunning ? '导入中...' : '开始导入' }}
          </el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import {
  Check, Delete, Edit, Plus, Refresh, Search, Reading, User, Folder,
  Collection, CircleCheck, CircleClose, Clock, FolderOpened, EditPen, OfficeBuilding,
  Coin, Location, View, Box, CollectionTag, Calendar, Grid, List,
  Close, Camera, Loading, Picture, Document, InfoFilled,
  Upload, Files, Download, Connection, DataLine, Warning, Aim, DocumentChecked
} from "@element-plus/icons-vue";
import {computed, onMounted,onUnmounted, reactive, ref, watch, nextTick} from "vue";
import {categoryAPI} from "@/api/category.js";
import {bookAPI} from "@/api/book.js";
import {borrowAPI} from "@/api/borrow.js";
import {userAPI} from "@/api/user.js";
import {useUserStore} from "@/stores/user.js";
import {ElMessage, ElMessageBox} from "element-plus";

const userStore = useUserStore();

// 格式化文件大小（Byte → KB/MB）
const formatFileSize = (bytes) => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
};

// 把后端返回的时间（可能是 [y,m,d,h,m,s] 数组 / ISO 字符串 / 时间戳）统一格式化为 yyyy-MM-dd HH:mm:ss
const formatTime = (t) => {
  if (!t) return '';
  let d;
  if (Array.isArray(t)) {
    // Jackson 默认 LocalDateTime 序列化为 [2026,8,18,10,30,0]
    const [y, mo, da, h = 0, mi = 0, s = 0] = t;
    d = new Date(y, mo - 1, da, h, mi, s);
  } else if (typeof t === 'number') {
    d = new Date(t);
  } else {
    // 字符串：兼容 "2026-08-18T10:30:00" 和 "2026-08-18 10:30:00"
    d = new Date(String(t).replace('T', ' ').replace(/-/g, '/'));
  }
  if (isNaN(d.getTime())) return String(t);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

// 计算两个时间点之间的耗时，格式化为 "X分Y秒" / "X秒" / "X时Y分"
const formatDuration = (start, end) => {
  const s = Array.isArray(start) ? new Date(start[0], start[1] - 1, start[2], start[3] || 0, start[4] || 0, start[5] || 0) : new Date(String(start).replace('T', ' ').replace(/-/g, '/'));
  const e = Array.isArray(end) ? new Date(end[0], end[1] - 1, end[2], end[3] || 0, end[4] || 0, end[5] || 0) : new Date(typeof end === 'number' ? end : String(end).replace('T', ' ').replace(/-/g, '/'));
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return '--';
  let diff = Math.max(0, Math.floor((e.getTime() - s.getTime()) / 1000));
  const h = Math.floor(diff / 3600); diff %= 3600;
  const m = Math.floor(diff / 60); const sec = diff % 60;
  if (h > 0) return `${h}时${m}分`;
  if (m > 0) return `${m}分${sec}秒`;
  return `${sec}秒`;
};

/* ===== 状态 ===== */
const loading = ref(false);
const submitLoading = ref(false);
const viewMode = ref('grid');
const searchForm = reactive({ title:'', author:'', categoryId:null, status:null });
const pagination = reactive({ current:1, size:12, total:0 });
const tableData = ref([]);
const categoryList = ref([]);
const stats = computed(() => ({
  availableCount: tableData.value.filter(b => b.status === 1).length,
  borrowedCount: tableData.value.filter(b => b.status === 0).length
}));

/* ===== 详情抽屉 ===== */
const detailVisible = ref(false);
const currentBook = ref(null);
const handleView = (book) => { currentBook.value = book; detailVisible.value = true; };

/* ===== 封面上传（参照 ProfileDialog 头像模式） ===== */
const coverFileInputRef = ref(null);
const coverUploading = ref(false);
const coverUploadPercent = ref(0);
// coverPreviewUrl：预览用（签名URL或本地Blob URL）
const coverPreviewUrl = ref('');
// coverChanged：标记是否上传了新封面（和 avatarChanged 一样）
const coverChanged = ref(false);

// ISBN填了才能上传
const canUpload = computed(() => !!formData.isbn && formData.isbn.trim() !== '');

// 点击封面区域 → 触发文件选择
const triggerSelectCover = () => {
  if (!canUpload.value) {
    ElMessage.warning('请先填写ISBN，再上传封面');
    return;
  }
  coverFileInputRef.value?.click();
};

// 选完文件 → 校验 → 上传
const onCoverFileSelected = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;

  // 类型校验
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    ElMessage.error('只支持 JPG/PNG/GIF/WEBP 格式的图片');
    return;
  }
  // 大小校验
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.error('图片文件不能超过 5MB');
    return;
  }

  // 本地预览（Blob URL，和头像一样）
  coverPreviewUrl.value = URL.createObjectURL(file);

  // 上传到COS
  coverUploading.value = true;
  coverUploadPercent.value = 10;
  try {
    const progressTimer = setInterval(() => {
      if (coverUploadPercent.value < 85) coverUploadPercent.value += Math.random() * 15;
    }, 150);

    // 调用后端上传接口，返回 cosKey
    const cosKey = await bookAPI.uploadCover(file, formData.isbn);

    clearInterval(progressTimer);
    coverUploadPercent.value = 100;

    // 存cosKey到表单（等保存时提交）
    formData.coverImage = cosKey;
    coverChanged.value = true;
    ElMessage.success('封面上传成功');
  } catch (err) {
    coverPreviewUrl.value = '';
    console.error('封面上传失败', err);
  } finally {
    setTimeout(() => {
      coverUploading.value = false;
      coverUploadPercent.value = 0;
    }, 600);
  }
};

// 移除封面
const handleRemoveCover = () => {
  formData.coverImage = null;
  coverPreviewUrl.value = '';
  coverChanged.value = true;
};

// ISBN改变时，如果是新增则清理封面
const handleIsbnChange = () => {
  if (!formData.id) {
    handleRemoveCover();
  }
};

// 对话框关闭时清理
const handleDialogClose = () => {
  coverPreviewUrl.value = '';
  coverChanged.value = false;
  coverUploading.value = false;
};


/* ===== 表单 ===== */
const dialogVisible = ref(false);
const dialogTitle = computed(() => formData.id ? '编辑图书' : '新增图书');
const formRef = ref();
const formData = reactive({
  id: null, title:'', author:'', categoryId:null, isbn:'',
  publisher:'', publishDate:'', price:0, location:'',
  totalQuantity:1, availableQuantity:1, status:1,
  coverImage:null, description:'',
  // ★ 新增：目录（长文本，按行用 \n 分隔）
  toc:'',
  // ★ 新增：索书号（如 I247.5/123）
  callNumber:''
});
const formRules = {
  title: [{required:true, message:'请输入书名', trigger:'blur'}],
  author: [{required:true, message:'请输入作者', trigger:'blur'}],
  categoryId: [{required:true, message:'请选择分类', trigger:'change'}],
  isbn: [{required:true, message:'请输入ISBN', trigger:'blur'}],
  // ★ 索书号不强制，但长度限制 50（后端 @Size(max=50)）
  callNumber: [{max:50, message:'索书号长度不超过 50 个字符', trigger:'blur'}]
};

const resetFormData = () => {
  Object.assign(formData, {
    id:null, title:'', author:'', categoryId:null, isbn:'',
    publisher:'', publishDate:'', price:0, location:'',
    totalQuantity:1, availableQuantity:1, status:1,
    coverImage:null, description:'',
    // ★ 新增：重置新字段
    toc:'',
    callNumber:''
  })
  if (coverPreviewUrl.value) {
    URL.revokeObjectURL(coverPreviewUrl.value)
  }
  coverPreviewUrl.value = ''
  coverChanged.value = false
}

const syncAvailableMax = () => {
  if (formData.availableQuantity > formData.totalQuantity) {
    formData.availableQuantity = formData.totalQuantity;
  }
};

const handleAdd = () => { resetFormData(); dialogVisible.value = true; };

// 编辑图书：参照头像模式
// formData.coverImage = null（不回填签名URL）
// coverPreviewUrl = row.coverImage（签名URL，仅用于预览展示）
const handleEdit = (row) => {
  resetFormData()
  Object.assign(formData, row)
  if (row.publishDate) formData.publishDate = String(row.publishDate)
  // ★ 修复1：不把后端返回的签名URL写入 formData.coverImage
  // formData.coverImage 只用来存上传新封面后返回的COS Key
  formData.coverImage = null
  // ★ 修复2：预览只用 coverPreviewUrl（后端返回的签名URL，仅用于展示，不会提交到后端）
  coverPreviewUrl.value = row.coverImage || ''
  coverChanged.value = false
  dialogVisible.value = true
}


const handleDelete = (row) => {
  ElMessageBox.confirm(`确定要删除图书"${row.title}"吗？`, '提示', {
    type:'warning', confirmButtonText:'确定', cancelButtonText:'取消'
  }).then(async () => {
    try {
      await bookAPI.remove(row.id);
      ElMessage.success('删除成功');
      loadData();
    } catch (e) { console.error('删除失败', e); }
  }).catch(() => {});
};

// 保存：参照头像模式
// 只有 coverChanged 为 true 时才提交 coverImage 字段
const handleSubmit = () => {
  formRef.value.validate(async (valid) => {
    if (!valid) return
    submitLoading.value = true
    try {
      // shallow copy 一份用于提交，避免污染表单原值
      const submitData = { ...formData }

      if (formData.id) {
        // ============== 编辑场景 ==============
        // 封面没换（coverChanged = false）：
        //   直接从 submitData 里 DELETE 掉 coverImage 字段
        //   → JSON里就不会出现 coverImage → BookConverter 没传 → 后端 Service 层再兜底保护
        // 封面换了（coverChanged = true）：
        //   formData.coverImage 已经是新上传返回的 COS Key，直接提交即可
        if (!coverChanged.value) {
          delete submitData.coverImage
        }
        await bookAPI.update(submitData)
        ElMessage.success('更新成功')
      } else {
        // ============== 新增场景 ==============
        // coverChanged=true：formData.coverImage=COS Key → 正常提交
        // coverChanged=false（没上传封面）：coverImage=null → 允许存null（数据库允许该字段为空）
        //   如果新增时想强制用户上传封面，在这里加校验即可
        if (!coverChanged.value) {
          delete submitData.coverImage
        }
        await bookAPI.save(submitData)
        ElMessage.success('新增成功')
      }
      dialogVisible.value = false
      loadData()
    } catch (e) {
      console.error('提交失败', e)
    } finally {
      submitLoading.value = false
    }
  })
}

/* ===== 封面色板 ===== */
const COVER_PALETTES = [
  ['#2D5F4E', '#4A8B6F'], ['#8B4513', '#CD853F'],
  ['#1B4D5A', '#3B7B8A'], ['#6B2D5C', '#A04E84'],
  ['#4A3F6B', '#7B6BA5'], ['#8B5A2B', '#C4956C'],
  ['#2C4A6E', '#5B7FA8'], ['#7A5C2E', '#B8965A'],
  ['#5A3A3A', '#8E6363'], ['#355E3B', '#5C8A62'],
  ['#4B2E5C', '#7A5C8E'], ['#1C3A4A', '#3D6B7D']
];
const getCoverGradient = (seed) => {
  const idx = Math.abs((seed || 0) + 7) % COVER_PALETTES.length;
  return `linear-gradient(145deg, ${COVER_PALETTES[idx][0]} 0%, ${COVER_PALETTES[idx][1]} 100%)`;
};
const getStockPercent = (book) => {
  if (!book.totalQuantity) return 0;
  return Math.min(100, Math.round((book.availableQuantity / book.totalQuantity) * 100));
};
const handleImgError = (item) => {
  if (item && item.coverImage) {
    item.coverImage = '';
  }
};

/* ===== 数据加载 ===== */
const loadCategoryList = async () => {
  try {
    const data = await categoryAPI.list();
    categoryList.value = data || [];
  } catch (e) { console.error('加载分类失败', e); }
};

const loadData = async () => {
  loading.value = true;
  try {
    const params = { current:pagination.current, size:pagination.size, ...searchForm };
    const data = await bookAPI.page(params);
    tableData.value = data.records || [];
    pagination.total = data.total || 0;
  } catch (e) { console.error('加载图书列表失败', e); }
  finally { loading.value = false; }
};

const handleSearch = () => { pagination.current=1; loadData(); };
const handleReset = () => {
  searchForm.title=''; searchForm.author='';
  searchForm.categoryId=null; searchForm.status=null;
  handleSearch();
};
const handleSizeChange = () => { pagination.current=1; loadData(); };

/* ============================================================
 * ★ 借阅弹窗（全局借阅 + 借阅本书 共用）
 *   对齐 BorrowList.vue 完整能力：
 *     - 借阅日期 / 应还日期 / 借阅类型 / 备注
 *     - 表单校验 rules
 *     - 系统配置动态提示（借期上限、借阅数量上限、逾期罚款、续借次数）
 *     - 图书摘要卡（封面+元数据+库存）
 *     - 借阅人摘要卡（头像+未归还借阅数/上限 进度条）
 *     - 提交成功后区分【直接借阅成功/申请中待审核/管理员代借成功】不同反馈
 * ============================================================ */
import { configAPI } from "@/api/config.js";
const borrowVisible = ref(false);
const borrowSubmitting = ref(false);
const borrowFormRef = ref();

// 系统配置（弹窗打开时加载一次；默认兜底值=后端默认值）
const sysConfig = reactive({
  maxBorrowDays: 30,
  maxBorrowCount: 5,
  finePerDay: '0.30',
  maxRenewCount: 2,
});

// 表单：lockedBook=true 表示从详情页进入，bookId 锁定不可改
const borrowForm = reactive({
  bookId: null,
  userId: null,
  borrowDate: '',     // 留空=今天
  dueDate: '',        // 留空=后端按 max_borrow_days 算
  remark: '',
  borrowType: '',     // 留空=后端按当前登录人角色自动判断
  lockedBook: false
});

// 表单校验规则（和 BorrowList.vue 一致 + 扩展借阅日/应还日约束）
const borrowRules = {
  bookId:   [{ required: true, message: '请选择要借阅的图书', trigger: 'change' }],
  userId:   [{ required: true, message: '请选择借阅人', trigger: 'change' }],
  dueDate:  [{
    validator: (_rule, value, callback) => {
      if (value && borrowForm.borrowDate) {
        if (new Date(value) < new Date(borrowForm.borrowDate)) {
          callback(new Error('应还日期不能早于借阅日期'));
          return;
        }
      }
      callback();
    },
    trigger: 'change'
  }]
};

// 远程搜索缓存
const bookSearchLoading = ref(false);
const bookSearchKeyword = ref('');
const bookSearchOptions = ref([]);
const userSearchLoading = ref(false);
const userSearchOptions = ref([]);

// 是否能指定借阅人：拥有 borrow:audit 权限即可代借
//   （需求原文："如果拥有 borrow:audit 权限，则借阅人开发"）
const canSelectBorrower = computed(() => userStore.hasPermission('borrow:audit'));

// 当前登录用户显示名
const currentUserName = computed(() => {
  const u = userStore.userInfo;
  return (u && (u.nickName || u.username)) || '当前用户';
});

/** 加载系统配置（弹窗前首次触发懒加载） */
let sysConfigLoaded = false;
async function ensureSysConfig() {
  if (sysConfigLoaded) return;
  try {
    const list = (await configAPI.list()) || [];
    const cfg = {};
    list.forEach(c => {
      if (c && c.configKey) cfg[c.configKey] = c.configValue;
    });
    if (cfg['max_borrow_days']  !== undefined) sysConfig.maxBorrowDays  = parseInt(cfg['max_borrow_days'])  || 30;
    if (cfg['max_borrow_count'] !== undefined) sysConfig.maxBorrowCount = parseInt(cfg['max_borrow_count']) || 5;
    if (cfg['fine_per_day']     !== undefined) sysConfig.finePerDay     = cfg['fine_per_day'] || '0.30';
    if (cfg['max_renew_count']  !== undefined) sysConfig.maxRenewCount  = parseInt(cfg['max_renew_count'])  || 2;
  } catch (_) { /* 默认兜底值即可 */ }
  sysConfigLoaded = true;
}

/* ---------- 摘要卡：选书 / 选人 ---------- */
/** 当前选中图书（详情页发起时或从下拉选中后命中） */
const selectedBook = computed(() => {
  if (!borrowForm.bookId) return null;
  const fromSearch = bookSearchOptions.value.find(b => b.id === borrowForm.bookId);
  if (fromSearch) return fromSearch;
  if (currentBook.value && currentBook.value.id === borrowForm.bookId) return currentBook.value;
  return null;
});

/** 当前选中借阅人 */
const selectedUser = computed(() => {
  if (!borrowForm.userId) return null;
  const fromSearch = userSearchOptions.value.find(u => u.id === borrowForm.userId);
  if (fromSearch) return fromSearch;
  if (userStore.userInfo && userStore.userInfo.id === borrowForm.userId) return userStore.userInfo;
  return null;
});

/** 借阅人当前未归还借阅数（用于摘要卡 进度条） */
const borrowingCountNow = ref(0);
let borrowingCountTimer = null;  // debounce

// 切换借阅人后实时查其未归还数量
watch(() => borrowForm.userId, (uid) => {
  borrowingCountNow.value = 0;
  if (!uid) return;
  if (borrowingCountTimer) clearTimeout(borrowingCountTimer);
  borrowingCountTimer = setTimeout(async () => {
    try {
      const u = selectedUser.value;
      if (!u || !u.username) return;
      // 并行取 借阅中(0)+逾期(2)+申请中(3) 三类总数
      const [res0, res2, res3] = await Promise.allSettled([
        borrowAPI.page({ username: u.username, status: 0, current:1, size:1 }),
        borrowAPI.page({ username: u.username, status: 2, current:1, size:1 }),
        borrowAPI.page({ username: u.username, status: 3, current:1, size:1 }),
      ]);
      borrowingCountNow.value = [res0, res2, res3].reduce((s, r) => {
        return s + (r.status === 'fulfilled' && r.value ? (r.value.total || 0) : 0);
      }, 0);
    } catch (_) { /* 查不到就显示 0 */ }
  }, 250);
}, { immediate: true });

/** 未归还借阅数进度条颜色（根据达到上限的比例变化） */
const borrowCountColor = computed(() => {
  const ratio = sysConfig.maxBorrowCount > 0 ? borrowingCountNow.value / sysConfig.maxBorrowCount : 0;
  if (ratio >= 1) return '#E07A5F';
  if (ratio >= 0.8) return '#E9C46A';
  return '#52B788';
});

/* ---------- 借期联动 ---------- */
/** 计算当前借期天数（应还日 - 借阅日），留空按系统配置默认算 */
const borrowDurationDays = computed(() => {
  const bStr = borrowForm.borrowDate || new Date().toISOString().slice(0, 10);
  let dStr = borrowForm.dueDate;
  if (!dStr) {
    const d = new Date(bStr);
    d.setDate(d.getDate() + sysConfig.maxBorrowDays);
    dStr = d.toISOString().slice(0, 10);
  }
  const bd = new Date(bStr).getTime();
  const dd = new Date(dStr).getTime();
  if (!bd || !dd || dd < bd) return sysConfig.maxBorrowDays;
  return Math.round((dd - bd) / 86400000);
});

/** 是否超过系统最大借期（自助借阅时会进入申请审核，代借不受影响） */
const exceedMaxBorrowDays = computed(() => borrowDurationDays.value > sysConfig.maxBorrowDays);

// 借阅日期变化时，如果 dueDate 为空 或 之前由本逻辑自动填过，就跟随更新
let _lastAutoDue = '';
watch(() => borrowForm.borrowDate, (newDate) => {
  if (!newDate) return;
  if (borrowForm.dueDate && borrowForm.dueDate !== _lastAutoDue) return;
  const d = new Date(newDate);
  d.setDate(d.getDate() + sysConfig.maxBorrowDays);
  _lastAutoDue = d.toISOString().slice(0, 10);
  borrowForm.dueDate = _lastAutoDue;
}, { immediate: false });

/* ---------- 弹窗打开 / 关闭 ---------- */
const openBorrowDialog = async (book) => {
  await ensureSysConfig();
  borrowForm.lockedBook = !!book;
  borrowForm.bookId = book ? book.id : null;
  if (book) { bookSearchOptions.value = [book]; } else { bookSearchOptions.value = []; }
  borrowForm.userId = canSelectBorrower.value ? null : (userStore.userInfo && userStore.userInfo.id);
  userSearchOptions.value = [];
  // 默认借阅日=今天
  borrowForm.borrowDate = new Date().toISOString().slice(0, 10);
  borrowForm.remark = '';
  borrowForm.borrowType = '';
  // 触发 dueDate 联动，自动填为 max 借期
  await nextTick();
  const d = new Date(borrowForm.borrowDate);
  d.setDate(d.getDate() + sysConfig.maxBorrowDays);
  _lastAutoDue = d.toISOString().slice(0, 10);
  borrowForm.dueDate = _lastAutoDue;
  if (borrowFormRef.value) borrowFormRef.value.clearValidate();
  borrowVisible.value = true;
};

const resetBorrowForm = () => {
  borrowForm.bookId = null;
  borrowForm.userId = null;
  borrowForm.borrowDate = '';
  borrowForm.dueDate = '';
  borrowForm.remark = '';
  borrowForm.borrowType = '';
  borrowForm.lockedBook = false;
  bookSearchOptions.value = [];
  userSearchOptions.value = [];
  bookSearchKeyword.value = '';
  borrowingCountNow.value = 0;
  borrowSubmitting.value = false;
};

// 远程搜索图书
const searchBooks = async (keyword) => {
  bookSearchKeyword.value = keyword || '';
  if (!keyword) {
    bookSearchOptions.value = borrowForm.lockedBook && currentBook.value ? [currentBook.value] : [];
    return;
  }
  bookSearchLoading.value = true;
  try {
    const data = await bookAPI.page({ current: 1, size: 15, title: keyword });
    bookSearchOptions.value = (data.records || []);
  } catch (e) {
    bookSearchOptions.value = [];
  } finally {
    bookSearchLoading.value = false;
  }
};

// 远程搜索用户（按用户名 或 昵称 模糊匹配，并行两个请求取并集去重）
const searchUsers = async (keyword) => {
  if (!keyword) {
    userSearchOptions.value = [];
    return;
  }
  userSearchLoading.value = true;
  try {
    const [byName, byNick] = await Promise.allSettled([
      userAPI.page({ current: 1, size: 15, username: keyword }),
      userAPI.page({ current: 1, size: 15, nickName: keyword })
    ]);
    const arr1 = (byName.status === 'fulfilled' && byName.value && byName.value.records) || [];
    const arr2 = (byNick.status === 'fulfilled' && byNick.value && byNick.value.records) || [];
    const seen = new Set();
    const merged = [];
    [...arr1, ...arr2].forEach(u => {
      if (!u || seen.has(u.id)) return;
      seen.add(u.id);
      merged.push(u);
    });
    userSearchOptions.value = merged;
  } catch (e) {
    userSearchOptions.value = [];
  } finally {
    userSearchLoading.value = false;
  }
};

/* ---------- 提交借阅 + 差异化反馈 ---------- */
/** 提交后查询刚创建的借阅记录，拿到 status 用于区分结果展示 */
async function queryLatestBorrow(username, bookId, bookTitle) {
  try {
    const p = { current:1, size:5 };
    if (username)  p.username = username;
    if (bookTitle) p.bookTitle = bookTitle;
    const r = await borrowAPI.page(p);
    const recs = (r && r.records) || [];
    const hit = recs.find(x => x.bookId === bookId);
    if (hit) return hit;
    if (recs.length) return recs[0];
  } catch (_) { /* ignore */ }
  return null;
}

// 提交借阅（调用唯一后端接口 POST /borrow）
const submitBorrow = async () => {
  if (borrowFormRef.value) {
    try { await borrowFormRef.value.validate(); }
    catch (_) { return; }
  } else {
    if (!borrowForm.bookId) { ElMessage.warning('请选择要借阅的图书'); return; }
    if (!borrowForm.userId) { ElMessage.warning('请选择借阅人'); return; }
  }
  borrowSubmitting.value = true;
  try {
    // 组装提交数据，空字符串不传后端让后端走默认值（和 BorrowList.vue 一致）
    const payload = {
      userId: borrowForm.userId,
      bookId: borrowForm.bookId,
    };
    if (borrowForm.borrowDate) payload.borrowDate = borrowForm.borrowDate;
    if (borrowForm.dueDate)    payload.dueDate    = borrowForm.dueDate;
    if (borrowForm.borrowType) payload.borrowType = borrowForm.borrowType;
    if (borrowForm.remark)     payload.remark     = borrowForm.remark;

    await borrowAPI.borrow(payload);

    // === 成功后差异化反馈 ===
    const u = selectedUser.value;
    const b = selectedBook.value;
    const rec = await queryLatestBorrow(
      u && u.username,
      borrowForm.bookId,
      b && b.title
    );
    const who = u ? (u.nickName || u.username) : '该读者';
    const what = b ? ('《' + b.title + '》') : '此书';
    const status = rec ? rec.status : null;
    const due = (rec && rec.dueDate) || borrowForm.dueDate;

    let message = '';
    if (status === 0 || status === 2) {
      message = `${who} 已成功借阅 ${what}，应还日期：${due || '系统计算'}`;
      ElMessage.success({ message, showClose: true, duration: 3500 });
    } else if (status === 3) {
      message = `${who} 申请借阅 ${what}，未满足直接借阅条件，已进入审核队列，待管理员审核通过后方可借阅。`;
      ElMessage.warning({ message: '已提交借阅申请，等待管理员审核', showClose: true, duration: 4000 });
      try {
        await ElMessageBox.alert(message, '借阅申请待审核', { type: 'warning', confirmButtonText: '我知道了' });
      } catch (_) { /* user close */ }
    } else {
      message = `${who} 申请借阅 ${what} 已提交，请到借阅记录中查看最新状态。`;
      ElMessage.success({ message, showClose: true, duration: 3000 });
    }

    borrowVisible.value = false;
    loadData();
    if (currentBook.value) {
      try {
        const bk = await bookAPI.getById(currentBook.value.id);
        Object.assign(currentBook.value, bk || {});
      } catch (_) { /* ignore */ }
    }
  } finally {
    borrowSubmitting.value = false;
  }
};

/* ============================================================
 * ★ 批量导入（核心）
 * ============================================================ */
const importVisible = ref(false);        // 导入对话框显示
const importTab = ref('book');           // 'book' 数据导入 | 'cover' 封面导入
const importMode = ref('async');         // 'async' 异步大规模 | 'sync' 同步小批量
const importFile = ref(null);            // 当前选择的文件
const importFileName = ref('');          // 文件名展示
const importRunning = ref(false);        // 导入执行中（禁用按钮）

// ---- 异步任务进度轮询状态 ----
const currentTaskId = ref(null);
const progressTimer = ref(null);
const progressInfo = reactive({
  status: 0, taskType: '', totalItems: 0,
  successItems: 0, failItems: 0, progress: 0,
  isRunning: false, errorMessage: '',
  startTime: null, endTime: null, errors: []
});

// 状态码 → 文字（0待处理/排队中 1处理中 2成功 3部分失败 4整体异常）
const progressStatusText = computed(() => {
  if (progressInfo.isRunning) {
    return progressInfo.status === 0 ? '排队中...' : '导入中...';
  }
  switch (progressInfo.status) {
    case 2: return '导入成功';
    case 3: return '部分失败';
    case 4: return '导入异常';
    default: return '导入完成';
  }
});

// 任务类型 → 中文标签
const taskTypeText = computed(() => {
  if (!progressInfo.taskType) return '';
  return progressInfo.taskType === 'BOOK_COVER' ? '图书封面导入' : '图书数据导入';
});

// ---- 文件选择（Excel/ZIP）----
const importFileInputRef = ref(null);
const openImportDialog = () => {
  // 打开前先清空
  importTab.value = 'book';
  importMode.value = 'async';
  clearImportState();
  importVisible.value = true;
};

const triggerSelectImportFile = () => importFileInputRef.value?.click();

const onImportFileSelected = (e) => {
  const file = e.target.files[0];
  e.target.value = '';  // 允许重复选同一文件
  if (!file) return;

  // 根据当前 tab 做不同校验
  if (importTab.value === 'book') {
    if (!/\.(xlsx|xls)$/i.test(file.name)) {
      ElMessage.error('请选择 Excel 文件（.xlsx / .xls）');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      ElMessage.error('Excel 文件不能超过 20MB');
      return;
    }
  } else {
    if (!/\.zip$/i.test(file.name)) {
      ElMessage.error('请选择 ZIP 压缩文件（图片以 ISBN 命名放在包内）');
      return;
    }
    if (file.size > 500 * 1024 * 1024) {
      ElMessage.error('ZIP 文件不能超过 500MB');
      return;
    }
  }
  importFile.value = file;
  importFileName.value = file.name;
};

const clearImportState = () => {
  importFile.value = null;
  importFileName.value = '';
  importRunning.value = false;
  stopProgressPolling();
  currentTaskId.value = null;
  Object.assign(progressInfo, {
    status:0, taskType:'', totalItems:0, successItems:0, failItems:0,
    progress:0, isRunning:false, errorMessage:'',
    startTime:null, endTime:null, errors:[]
  });
};

// ---- 点击导入按钮 ----
const handleStartImport = async () => {
  if (!importFile.value) {
    ElMessage.warning('请先选择文件');
    return;
  }
  if (importMode.value === 'sync') {
    // 同步模式 ≤20 条，直接拿结果
    if (importTab.value === 'book') {
      await doSyncImportBooks();
    } else {
      await doSyncImportCovers();
    }
  } else {
    // 异步模式 → 返回 taskId → 轮询进度
    if (importTab.value === 'book') {
      await doAsyncImportBooks();
    } else {
      await doAsyncImportCovers();
    }
  }
};

const doSyncImportBooks = async () => {
  importRunning.value = true;
  try {
    const res = await bookAPI.importBooks(importFile.value);
    showSyncImportResult(res, '图书数据');
  } finally {
    importRunning.value = false;
  }
};
const doSyncImportCovers = async () => {
  importRunning.value = true;
  try {
    const res = await bookAPI.importCovers(importFile.value);
    showSyncImportResult(res, '图书封面');
  } finally {
    importRunning.value = false;
  }
};
const showSyncImportResult = (res, typeName) => {
  const { successCount = 0, failCount = 0, errors = [] } = res || {};
  progressInfo.successItems = successCount;
  progressInfo.failItems = failCount;
  progressInfo.progress = 100;
  progressInfo.errors = errors;
  if (failCount === 0) {
    ElMessage.success(`${typeName}导入成功，共 ${successCount} 条`);
    loadData();  // 刷新列表
  } else {
    ElMessage.warning(`${typeName}导入完成：成功 ${successCount} 条，失败 ${failCount} 条，请查看失败明细`);
  }
};

const doAsyncImportBooks = async () => {
  importRunning.value = true;
  try {
    const res = await bookAPI.asyncImportBooks(importFile.value);
    currentTaskId.value = res.taskId;
    startProgressPolling();
  } catch(e) {
    importRunning.value = false;
  }
};
const doAsyncImportCovers = async () => {
  importRunning.value = true;
  try {
    const res = await bookAPI.asyncImportCovers(importFile.value);
    currentTaskId.value = res.taskId;
    startProgressPolling();
  } catch(e) {
    importRunning.value = false;
  }
};

// ---- 进度轮询 ----
const startProgressPolling = () => {
  stopProgressPolling();
  // 立即查一次，再每 2s 轮询
  fetchProgressOnce();
  progressTimer.value = setInterval(fetchProgressOnce, 2000);
};

const stopProgressPolling = () => {
  if (progressTimer.value) {
    clearInterval(progressTimer.value);
    progressTimer.value = null;
  }
};

const fetchProgressOnce = async () => {
  if (!currentTaskId.value) return;
  try {
    const data = await bookAPI.getImportProgress(currentTaskId.value);
    Object.assign(progressInfo, {
      status: data.status ?? 0,
      taskType: data.taskType ?? '',
      totalItems: data.totalItems ?? 0,
      successItems: data.successItems ?? 0,
      failItems: data.failItems ?? 0,
      progress: data.progress ?? 0,
      isRunning: !!data.isRunning,
      errorMessage: data.errorMessage ?? '',
      startTime: data.startTime ?? null,
      endTime: data.endTime ?? null,
      errors: data.errors ?? []
    });
    if (!data.isRunning) {
      // 任务结束
      stopProgressPolling();
      importRunning.value = false;
      const typeLabel = progressInfo.taskType === 'BOOK_COVER' ? '图书封面' : '图书数据';
      const dur = (progressInfo.startTime && progressInfo.endTime)
        ? `（耗时 ${formatDuration(progressInfo.startTime, progressInfo.endTime)}）`
        : '';
      if (progressInfo.errorMessage) {
        ElMessage.error(`${typeLabel}导入异常${dur}：${progressInfo.errorMessage}`);
      } else if (progressInfo.failItems === 0) {
        ElMessage.success(`${typeLabel}导入完成${dur}：全部成功 ${progressInfo.successItems} 条`);
        loadData();
      } else {
        ElMessage.warning(`${typeLabel}导入完成${dur}：成功 ${progressInfo.successItems} 条，失败 ${progressInfo.failItems} 条，请查看失败明细`);
        loadData();
      }
    }
  } catch (e) {
    // 查询失败不一定致命，等下一轮
  }
};

// ---- 下载模板 ----
const handleDownloadTemplate = async () => {
  try {
    await bookAPI.downloadTemplate();
  } catch (_) { /* API 内已提示错误 */ }
};

// 离开页面前清理定时器
onUnmounted(() => { stopProgressPolling(); });

onMounted(async () => { await loadCategoryList(); loadData(); });
</script>

<style scoped>
/* ===== 基础 ===== */
.book-container { padding:0; background:transparent; }

/* ===== 搜索区 ===== */
.search-section {
  background: linear-gradient(135deg, #2D5F4E 0%, #3A7B6A 55%, #5BA88F 100%);
  border-radius:16px; padding:22px; margin-bottom:16px;
  box-shadow:0 6px 20px rgba(45,95,78,0.18);
  position:relative; overflow:hidden;
}
.search-section::after {
  content:''; position:absolute; top:-40%; right:-10%;
  width:300px; height:300px;
  background:radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%);
  border-radius:50%; pointer-events:none;
}
.search-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; position:relative; z-index:1; }
.header-title-box { display:flex; align-items:center; gap:12px; }
.search-icon { font-size:24px; color:#fff; background:rgba(255,255,255,0.18); padding:9px; border-radius:12px; }
.search-title { font-size:20px; font-weight:700; color:#fff; display:block; }
.search-subtitle { font-size:12px; color:rgba(255,255,255,0.75); margin:3px 0 0; }
.view-toggle { display:flex; gap:4px; background:rgba(255,255,255,0.15); border-radius:10px; padding:3px; }
.toggle-btn { border:none; background:transparent; cursor:pointer; padding:7px 12px; border-radius:8px; color:rgba(255,255,255,0.8); display:flex; align-items:center; justify-content:center; transition:all 0.2s ease; font-size:16px; }
.toggle-btn.active { background:#fff; color:#2D5F4E; }
.toggle-btn:hover:not(.active) { background:rgba(255,255,255,0.12); }
.search-form { background:#fff; border-radius:12px; padding:20px; box-shadow:0 4px 14px rgba(0,0,0,0.05); }
.search-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:14px; }
.search-grid :deep(.el-form-item) { margin-bottom:0; }
.search-grid :deep(.el-form-item__label) { font-weight:500; color:#374151; }
.search-buttons { display:flex; justify-content:center; gap:12px; padding-top:14px; border-top:1px dashed #e5e7eb; }
.btn-search { background:linear-gradient(135deg,#2D5F4E,#3A7B6A); border:none; padding:9px 32px; font-weight:500; border-radius:9px; }
.btn-search:hover { background:linear-gradient(135deg,#264E40,#326B5C); transform:translateY(-1px); }
.btn-reset { padding:9px 32px; font-weight:500; border-radius:9px; }

/* ===== 数据概览条 ===== */
.stats-bar { background:#fff; border-radius:14px; padding:16px 24px; margin-bottom:16px; display:flex; align-items:center; box-shadow:0 2px 8px rgba(0,0,0,0.04); }
.stat-item { display:flex; align-items:center; gap:8px; flex:1; }
.stat-icon { font-size:22px; }
.stat-icon-total { color:#2D5F4E; }
.stat-icon-avail { color:#52B788; }
.stat-icon-borrow { color:#E07A5F; }
.stat-icon-cat { color:#6B7FA8; }
.stat-label { font-size:13px; color:#6b7280; }
.stat-num { font-size:22px; font-weight:700; color:#1f2937; }
.stat-divider { width:1px; height:32px; background:#e5e7eb; margin:0 12px; }

/* ===== 工具栏 ===== */
.toolbar { background:#fff; border-radius:14px; padding:14px 22px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 2px 8px rgba(0,0,0,0.04); }
.toolbar-left { display:flex; align-items:center; gap:10px; }
.toolbar-title { font-size:17px; font-weight:600; color:#374151; }
.toolbar-count { font-size:12px; color:#2D5F4E; background:rgba(45,95,78,0.08); padding:3px 12px; border-radius:12px; font-weight:500; }
.btn-add { background:linear-gradient(135deg,#2D5F4E,#3A7B6A); border:none; padding:9px 20px; font-weight:500; border-radius:9px; }
.btn-add:hover { background:linear-gradient(135deg,#264E40,#326B5C); transform:translateY(-1px); }
.btn-import { background:linear-gradient(135deg,#C77D4A,#D4A574); border:none; padding:9px 20px; font-weight:500; border-radius:9px; color:#fff; }
.btn-import:hover { background:linear-gradient(135deg,#B86A38,#C79863); transform:translateY(-1px); box-shadow:0 6px 16px rgba(199,125,74,0.3); }
/* 工具栏：全局借阅按钮 */
.btn-borrow { background:linear-gradient(135deg,#3A7B6A,#52B788); border:none; padding:9px 20px; font-weight:500; border-radius:9px; color:#fff; }
.btn-borrow:hover { background:linear-gradient(135deg,#2D5F4E,#40916c); transform:translateY(-1px); box-shadow:0 6px 16px rgba(58,123,106,0.3); }

/* ===== 网格视图 ===== */
.grid-view { margin-bottom:16px; }
.grid-wrapper { display:grid; grid-template-columns:repeat(auto-fill, minmax(380px,1fr)); gap:20px; }

/* 卡片整体：水平布局，左图右信息 */
.book-card {
  background:#ffffff;
  border-radius:16px;
  overflow:hidden;
  border:1px solid #e8eaed;
  box-shadow:0 3px 12px rgba(0,0,0,0.08);
  transition:all 0.3s cubic-bezier(0.25,0.8,0.25,1);
  cursor:pointer;
  display:flex;
  flex-direction:row;
  height:auto;
}
.book-card:hover {
  transform:translateY(-4px);
  box-shadow:0 12px 28px rgba(0,0,0,0.14);
  border-color:#d0d3d8;
}

/* 左侧封面区：标准3:4图书比例，左侧两角圆角 */
.card-cover {
  width:140px;
  aspect-ratio: 3 / 4;
  flex-shrink:0;
  position:relative;
  display:flex;
  align-items:center;
  justify-content:center;
  overflow:hidden;
  border-radius:16px 0 0 16px;
}
.cover-spine {
  position:absolute;
  left:0; top:0; bottom:0;
  width:5px;
  background:rgba(0,0,0,0.25);
  box-shadow:2px 0 6px rgba(0,0,0,0.18);
  z-index:2;
}
.cover-content {
  width:100%;
  height:100%;
  overflow:hidden;
  display:flex;
  align-items:center;
  justify-content:center;
  z-index:1;
}
.cover-img { width:100%; height:100%; object-fit:cover; }
.cover-placeholder {
  display:flex; flex-direction:column; align-items:center; justify-content:center;
  gap:8px; width:100%; height:100%; padding:10px;
}
.placeholder-icon { font-size:32px; color:rgba(255,255,255,0.55); }
.placeholder-title {
  color:rgba(255,255,255,0.75); font-size:11px; font-weight:500;
  text-align:center; line-height:1.35;
  display:-webkit-box; -webkit-line-clamp:4; -webkit-box-orient:vertical; overflow:hidden;
}

/* 右侧信息区：疏朗排版 */
.card-body {
  flex:1;
  display:flex;
  flex-direction:column;
  padding:18px 20px 16px;
  min-width:0;
  gap:10px;
  overflow:hidden;
}

/* 第一行：分类标签 + 状态标签 */
.card-top-row {
  display:flex; justify-content:space-between; align-items:center;
}
.tag-category {
  font-size:11px;
  color:#2D5F4E;
  background:rgba(45,95,78,0.1);
  padding:3px 10px;
  border-radius:10px;
  font-weight:600;
  letter-spacing:0.3px;
}

/* 状态标签：小圆点+文字，淡色背景 */
.card-status {
  display:flex; align-items:center; gap:5px;
  font-size:11px; font-weight:600;
  padding:3px 10px;
  border-radius:10px;
}
.status-dot { width:6px; height:6px; border-radius:50%; }
.st-ok { background:rgba(82,183,136,0.12); color:#40916c; }
.st-ok .status-dot { background:#52B788; box-shadow:0 0 4px rgba(82,183,136,0.5); }
.st-out { background:rgba(224,122,95,0.12); color:#E07A5F; }
.st-out .status-dot { background:#E07A5F; box-shadow:0 0 4px rgba(224,122,95,0.5); }

/* 书名 */
.book-title {
  font-size:17px;
  font-weight:700;
  color:#1f2937;
  margin:0;
  line-height:1.3;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}

/* 作者行 */
.book-author {
  font-size:13px;
  color:#6b7280;
  margin:0;
  display:flex; align-items:center; gap:5px;
  line-height:1;
}
.book-author .el-icon { font-size:12px; color:#9ca3af; }

/* 出版社 + 价格 */
.book-meta {
  display:flex; gap:14px; margin:0; flex-wrap:nowrap;
}
.meta-item {
  font-size:12px; color:#6b7280;
  display:flex; align-items:center; gap:4px;
  white-space:nowrap;
  overflow:hidden; text-overflow:ellipsis;
}
.meta-item .el-icon { font-size:12px; color:#9ca3af; }

/* 库存条 */
.stock-section { margin:0; }
.stock-bar {
  height:4px;
  background:#f0f1f3;
  border-radius:4px;
  overflow:hidden;
  margin-bottom:6px;
}
.stock-bar.sm { height:3px; }
.stock-bar-fill {
  height:100%;
  background:linear-gradient(90deg,#52B788,#40916c);
  border-radius:4px;
  transition:width 0.5s ease;
}
.stock-text { font-size:12px; color:#6b7280; display:flex; align-items:center; gap:3px; }
.stock-text b { color:#40916c; font-weight:700; }

/* 操作按钮 */
.card-actions {
  display:flex; gap:8px;
  margin-top:auto;
  padding-top:4px;
}
.action-btn {
  flex:1;
  display:inline-flex; align-items:center; justify-content:center;
  gap:4px;
  padding:7px 0;
  border:none;
  border-radius:9px;
  font-size:12px;
  cursor:pointer;
  transition:all 0.2s ease;
  font-weight:600;
}
.action-btn.detail { background:#f0f6f4; color:#2D5F4E; }
.action-btn.detail:hover { background:#2D5F4E; color:#fff; }
.action-btn.edit { background:#eef8f2; color:#40916c; }
.action-btn.edit:hover { background:#40916c; color:#fff; }
.action-btn.delete { flex:0 0 36px; background:#fdf1ef; color:#E07A5F; }
.action-btn.delete:hover { background:#E07A5F; color:#fff; }

/* 弹窗取消/关闭按钮 — 透明绿色（与详情按钮风格一致） */
.dialog-cancel-btn {
  background: #f0f6f4 !important;
  color: #2D5F4E !important;
  border: none !important;
}
.dialog-cancel-btn:hover {
  background: #2D5F4E !important;
  color: #fff !important;
}

/* ===== 列表视图 ===== */
.list-view { margin-bottom:16px; }
.list-wrapper { display:flex; flex-direction:column; gap:12px; }
.list-item { background:#fff; border-radius:14px; padding:16px; display:flex; gap:16px; align-items:center; box-shadow:0 2px 8px rgba(0,0,0,0.04); transition:all 0.25s ease; cursor:pointer; }
.list-item:hover { box-shadow:0 8px 20px rgba(0,0,0,0.08); transform:translateX(3px); }
.list-cover { width:56px; height:76px; border-radius:6px; flex-shrink:0; display:flex; align-items:center; justify-content:center; overflow:hidden; box-shadow:0 3px 8px rgba(0,0,0,0.12); }
.list-cover-img { width:100%; height:100%; object-fit:cover; }
.list-cover-icon { font-size:24px; color:rgba(255,255,255,0.7); }
.list-info { flex:1; min-width:0; }
.list-info-top { display:flex; align-items:center; gap:10px; margin-bottom:6px; }
.list-title { font-size:16px; font-weight:600; color:#1f2937; margin:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.list-status { flex-shrink:0; font-size:11px; font-weight:600; padding:2px 9px; border-radius:10px; }
.ls-ok { background:rgba(82,183,136,0.12); color:#40916c; }
.ls-out { background:rgba(224,122,95,0.12); color:#E07A5F; }
.list-meta-row { display:flex; gap:14px; flex-wrap:wrap; margin-bottom:8px; }
.list-meta { font-size:12.5px; color:#6b7280; display:flex; align-items:center; gap:4px; }
.list-meta .el-icon { font-size:13px; color:#9ca3af; }
.list-stock-row { display:flex; align-items:center; gap:8px; }
.list-stock-text { font-size:12px; color:#6b7280; }
.list-stock-text b { color:#40916c; font-weight:600; }
.list-actions { display:flex; gap:8px; flex-shrink:0; }
.list-actions .action-btn { flex:0 0 auto; padding:7px 14px; white-space:nowrap; }
.list-actions .action-btn.delete { flex:0 0 auto; padding:7px 12px; }

/* ===== 动画 ===== */
.card-fade-enter-active, .card-fade-leave-active { transition:all 0.3s ease; }
.card-fade-enter-from { opacity:0; transform:translateY(14px) scale(0.97); }
.card-fade-leave-to { opacity:0; transform:scale(0.92); }

/* ===== 分页 ===== */
.pagination-wrapper { display:flex; justify-content:flex-end; padding:16px 22px; background:#fff; border-radius:14px; box-shadow:0 2px 8px rgba(0,0,0,0.04); }
.pagination-wrapper :deep(.el-pagination.is-background .el-pager li:not(.is-disabled).is-active) { background:linear-gradient(135deg,#2D5F4E,#3A7B6A); }

/* ===== 详情弹窗 =====
   设计方向：温暖文学风，编号式区块标题，干净信息网格 */
.detail-root { display:flex; flex-direction:column; height:100%; min-height:0; background:#FAF8F5; }

/* 标题栏 */
.detail-header { display:flex; justify-content:space-between; align-items:center; padding:18px 28px; background:#fff; border-bottom:1px solid #ECE7DE; flex-shrink:0; }
.dh-left { display:flex; align-items:center; gap:14px; }
.dh-badge { width:40px; height:40px; border-radius:12px; background:linear-gradient(135deg,#1B4332,#2D5F4E); display:flex; align-items:center; justify-content:center; color:#D4A574; font-size:20px; box-shadow:0 4px 12px rgba(27,67,50,0.25); }
.dh-titles { display:flex; flex-direction:column; gap:1px; }
.dh-title { font-size:17px; font-weight:800; color:#1A1A2E; letter-spacing:0.5px; }
.dh-subtitle { font-size:10px; font-weight:500; color:#B8AFA0; letter-spacing:1.5px; text-transform:uppercase; }
.dh-close { width:36px; height:36px; border-radius:50%; display:flex; align-items:center; justify-content:center; cursor:pointer; color:#9B9388; background:#F5F2EC; transition:all 0.25s; font-size:16px; }
.dh-close:hover { background:#E07A5F; color:#fff; transform:rotate(90deg); }

/* 三栏内容 */
.detail-body { flex:1; display:flex !important; gap:24px; padding:16px 24px; overflow-y:auto; min-height:0; align-items:flex-start !important; }

/* 左栏：书名在上 + 封面标准比例 3:4 */
.detail-col-left { width:200px !important; flex-shrink:0 !important; display:flex !important; flex-direction:column; }
.detail-col-left .detail-title-section { margin-bottom:14px; padding-bottom:12px; border-bottom:2px solid #ECE7DE; flex-shrink:0; }
.cover-stage { position:relative; flex-shrink:0; }
.detail-cover { width:100%; aspect-ratio:3/4; border-radius:8px; display:flex !important; align-items:center; justify-content:center; overflow:hidden; box-shadow:0 12px 32px rgba(0,0,0,0.2), 0 2px 8px rgba(0,0,0,0.1); position:relative; }
.detail-cover::before { content:''; position:absolute; left:0; top:0; bottom:0; width:8px; background:linear-gradient(180deg, rgba(0,0,0,0.3), rgba(0,0,0,0.15)); border-radius:8px 0 0 8px; }
.detail-cover-img { width:100%; height:100%; object-fit:cover; }
.detail-cover-ph { display:flex; flex-direction:column; align-items:center; gap:10px; width:100%; height:100%; background:rgba(255,255,255,0.1); justify-content:center; padding:16px; }
.detail-cover-ph .el-icon { font-size:42px; color:rgba(255,255,255,0.55); }
.detail-cover-ph span { color:rgba(255,255,255,0.8); font-size:12px; font-weight:500; text-align:center; }
.detail-status-badge { position:absolute; bottom:-10px; left:50%; transform:translateX(-50%); padding:5px 16px; border-radius:20px; font-size:11px; font-weight:700; display:flex; align-items:center; gap:5px; box-shadow:0 4px 12px rgba(0,0,0,0.15); white-space:nowrap; }
.dsb-ok { background:linear-gradient(135deg,#52B788,#40916c); color:#fff; }
.dsb-out { background:linear-gradient(135deg,#E07A5F,#D4634A); color:#fff; }
.status-dot-sm { width:6px; height:6px; border-radius:50%; background:#fff; }

/* 中栏 */
.detail-col-center { flex:1; min-width:0; display:flex; flex-direction:column; }
.detail-title-section { margin-bottom:16px; padding-bottom:12px; border-bottom:2px solid #ECE7DE; }
.detail-book-title { font-size:22px; font-weight:800; color:#1A1A2E; margin:0 0 4px; line-height:1.25; letter-spacing:-0.3px; }
.detail-book-author { font-size:12px; color:#7C7569; margin:0; display:flex; align-items:center; gap:5px; font-weight:500; }
.detail-book-author .el-icon { font-size:12px; color:#B8AFA0; }

/* 区块通用 */
.detail-block { margin-bottom:14px; }
.detail-block:last-child { margin-bottom:0; }
.block-header { display:flex; align-items:center; gap:10px; margin-bottom:8px; }
.block-num { font-size:13px; font-weight:800; color:#D4A574; font-family:'Georgia',serif; letter-spacing:0.5px; min-width:22px; }
.block-title { font-size:14px; font-weight:700; color:#1A1A2E; letter-spacing:0.3px; }
.block-line { flex:1; height:1px; background:linear-gradient(90deg, #ECE7DE, transparent); }

/* 信息网格 — 更紧凑 */
.info-grid { display:grid; grid-template-columns:1fr 1fr; gap:1px; background:#ECE7DE; border-radius:8px; overflow:hidden; }
.info-cell { display:flex; flex-direction:column; gap:1px; padding:7px 12px; background:#fff; }
.info-key { font-size:10px; font-weight:600; color:#A89F90; letter-spacing:0.5px; text-transform:uppercase; }
.info-val { font-size:13px; font-weight:600; color:#1A1A2E; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.info-val.price { color:#C77D4A; font-size:15px; }
.info-val .stock-num { color:#2D5F4E; font-size:16px; }
.info-val .stock-sep { color:#D1CBBE; margin:0 3px; }
.info-val .stock-total { color:#9B9388; }
.info-val .stock-unit { font-size:11px; color:#B8AFA0; margin-left:2px; }
.info-cat-tag { font-size:12px; color:#1B4332; background:rgba(27,67,50,0.08); padding:3px 10px; border-radius:6px; font-weight:600; }

/* 内容简介 */
.desc-body { background:#fff; border-radius:8px; padding:12px 14px; border:1px solid #ECE7DE; }
.desc-text { font-size:14px; color:#4A4540; line-height:1.75; margin:0; text-indent:2em; }

/* 右栏 — 高度与左栏一致 */
.detail-col-right { width:240px !important; flex-shrink:0 !important; display:flex !important; flex-direction:column; align-self:stretch !important; }
.detail-col-right .detail-block { flex:1; display:flex; flex-direction:column; }
.detail-col-right .toc-empty { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; padding:24px 14px; background:#fff; border-radius:8px; border:1px solid #ECE7DE; }
.toc-empty-icon { font-size:36px; color:#D1CBBE; }
.toc-empty-text { font-size:14px; color:#9B9388; font-weight:600; margin:0; }
.toc-empty-hint { font-size:12px; color:#C4BCB0; }
.toc-body {
  flex:1; background:#fff; border-radius:8px; border:1px solid #ECE7DE;
  overflow-y:auto; max-height:420px;
}
.toc-list { list-style:none; padding:12px 14px; margin:0; }
.toc-item {
  display:flex; gap:10px; padding:7px 0;
  border-bottom:1px dashed #F0EDE7;
  font-size:13px; line-height:1.5; align-items:flex-start;
}
.toc-item:last-child { border-bottom:none; }
.toc-line-num {
  flex-shrink:0; width:22px; height:22px; border-radius:6px;
  background:linear-gradient(135deg,#2D5F4E,#3A7B6A);
  color:#fff; font-size:11px; font-weight:700;
  display:flex; align-items:center; justify-content:center;
}
.toc-line-text { color:#374151; word-break:break-all; }
.info-status-tag {
  font-size:11px; font-weight:600; padding:2px 10px; border-radius:10px;
}
.ist-ok { background:rgba(82,183,136,0.12); color:#40916c; }
.ist-out { background:rgba(224,122,95,0.12); color:#E07A5F; }

/* 底部操作 */
.detail-footer { display:flex; justify-content:flex-end; gap:10px; padding:16px 28px; border-top:1px solid #ECE7DE; flex-shrink:0; background:#fff; }
.detail-btn-close { padding:9px 24px; border-radius:8px; border:1px solid #D1CBBE; color:#7C7569; font-weight:500; }
.detail-btn-close:hover { border-color:#C77D4A; color:#C77D4A; background:#FFF8F0; }
.detail-btn-borrow { color:#3A7B6A !important; border-color:#3A7B6A !important; padding:9px 24px; border-radius:8px; font-weight:600; background:transparent; }
.detail-btn-borrow:hover { background:#3A7B6A !important; color:#fff !important; border-color:#3A7B6A !important; box-shadow:0 6px 16px rgba(58,123,106,0.22); }
.detail-btn-edit { background:linear-gradient(135deg,#1B4332,#2D5F4E); border:none; padding:9px 24px; border-radius:8px; font-weight:600; letter-spacing:0.3px; }
.detail-btn-edit:hover { background:linear-gradient(135deg,#2D5F4E,#3A7B6A); box-shadow:0 6px 16px rgba(27,67,50,0.3); }

/* ===== 借阅弹窗 ===== */
.borrow-form-wrap { display:flex; gap:20px; padding:6px 4px 0 4px; }
.borrow-form-left { flex:1 1 0; min-width:0; }
.borrow-form-left .el-form-item { margin-bottom:16px; }
.borrow-dates-row { display:flex; gap:14px; align-items:flex-start; }
.form-hint-tip { margin-top:6px; font-size:12px; color:#9B9388; display:flex; align-items:center; gap:4px; }
.form-hint-tip .el-icon { color:#3A7B6A; }
.form-tip-line {
  display:flex; align-items:center; gap:6px;
  font-size:12px; color:#7C7569;
  padding:6px 12px; background:#F4F2EE; border-radius:6px;
  margin: -6px 0 14px 0;
}
.form-tip-line b { color:#1B4332; font-weight:700; }
.form-tip-line .el-icon { color:#3A7B6A; }
.tip-warn { color:#E07A5F; font-weight:600; margin-left:6px; }
.tip-ok   { color:#40916c; margin-left:6px; }
.borrow-self-tip {
  padding:10px 14px; background:#E8F3EF; border:1px solid #D4E6DF;
  border-radius:8px; color:#2D5F4E; font-size:13px;
  display:flex; align-items:center; margin-bottom:12px; margin-left:84px;
}
.borrow-self-tip b { color:#1B4332; }
.borrow-alert { margin-top:4px; border-radius:8px; }
.borrow-submit-btn { background:linear-gradient(135deg,#3A7B6A,#52B788); border:none; padding:9px 26px; border-radius:8px; font-weight:600; }
.borrow-submit-btn:hover { background:linear-gradient(135deg,#2D5F4E,#40916c) !important; box-shadow:0 6px 16px rgba(58,123,106,0.3); }

/* 右侧：摘要卡 */
.borrow-summary-card {
  width: 264px; flex-shrink: 0;
  display:flex; flex-direction:column; gap:14px;
  padding: 14px; background: #FAF8F5; border:1px solid #EEE8DF;
  border-radius: 10px;
}
.summary-block {
  background:#fff; border:1px solid #EEE8DF; border-radius:8px; padding:12px;
  box-shadow: 0 2px 8px rgba(143, 130, 106, 0.06);
}
.summary-title {
  font-weight:700; font-size:13px; color:#1A1A2E;
  display:flex; align-items:center; gap:6px;
  padding-bottom:10px; margin-bottom:10px;
  border-bottom:1px dashed #ECE7DE;
}
.summary-title .el-icon { color:#3A7B6A; }
.summary-book { display:flex; gap:10px; align-items:flex-start; }
.summary-cover {
  width:72px; height:96px; flex-shrink:0;
  border-radius:6px; overflow:hidden;
  box-shadow: 0 3px 8px rgba(26,26,46,0.15);
  background: #F4F2EE;
}
.cover-empty {
  width:100%; height:100%;
  display:flex; align-items:center; justify-content:center;
  font-size:11px; color:#9B9388;
}
.summary-book-meta { flex:1; min-width:0; font-size:12px; }
.summary-book-meta .book-name {
  font-weight:700; font-size:13px; color:#1A1A2E;
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
  margin-bottom:6px;
}
.meta-line {
  display:flex; gap:6px; margin-bottom:3px; color:#7C7569;
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
}
.meta-line .meta-label {
  flex-shrink:0; width:44px; color:#9B9388; font-weight:500;
}
.summary-user { display:flex; gap:10px; align-items:flex-start; }
.summary-user-meta { flex:1; min-width:0; font-size:12px; }
.user-name { font-weight:700; font-size:14px; color:#1A1A2E; }
.user-acct { color:#9B9388; font-size:11px; margin-bottom:8px; }
.user-stat {
  display:flex; justify-content:space-between; align-items:baseline;
  padding:4px 0;
}
.user-stat .stat-item { font-size:14px; color:#1B4332; font-weight:600; }
.user-stat .stat-label { color:#9B9388; font-size:11px; }

/* ===== 对话框（新增/编辑）=====
   设计方向：编号式分组标题，温暖底色，精致输入框 */
.dialog-body { display:flex; gap:24px; padding:24px 28px; background:#FAF8F5; }

/* 表单左栏：封面上传 */
.form-left { width:220px; flex-shrink:0; }
.cover-upload-card {
  background:#fff;
  border-radius:12px;
  padding:18px;
  border:1px solid #ECE7DE;
  position:sticky;
  top:0;
}
.cover-upload-title {
  font-size:12px; font-weight:700; color:#1A1A2E;
  display:flex; align-items:center; gap:6px;
  margin-bottom:14px;
  letter-spacing:0.3px;
}
.cover-upload-title .el-icon { font-size:15px; color:#D4A574; }
.cover-upload-wrap { position:relative; margin-bottom:10px; }
.cover-upload-area {
  width:100%; aspect-ratio:3/4;
  border-radius:8px; overflow:hidden;
  cursor:pointer; position:relative;
  border:2px dashed #D1CBBE;
  background:#FAF8F5;
  transition:all 0.25s ease;
  display:flex; align-items:center; justify-content:center;
}
.cover-upload-area:hover {
  border-color:#1B4332;
  box-shadow:0 8px 20px rgba(27,67,50,0.12);
}
.cover-upload-area.is-disabled { opacity:0.5; cursor:not-allowed; }
.cover-upload-area.is-disabled:hover { border-color:#D1CBBE; box-shadow:none; }
.cover-preview-img { width:100%; height:100%; object-fit:cover; position:absolute; inset:0; }
.cover-upload-loading {
  position:absolute; inset:0;
  background:rgba(250,248,245,0.92);
  display:flex; flex-direction:column; align-items:center; justify-content:center;
  gap:8px; color:#1B4332; font-size:13px; font-weight:600; z-index:3;
}
.cover-upload-mask {
  position:absolute; inset:0;
  display:flex; flex-direction:column; align-items:center; justify-content:center;
  gap:6px; background:rgba(0,0,0,0); transition:all 0.25s ease; z-index:2;
}
.cover-upload-area:hover .cover-upload-mask { background:rgba(0,0,0,0.5); }
.mask-camera { font-size:24px; color:#fff; }
.mask-text { font-size:12px; font-weight:600; color:#fff; }
.cover-empty-placeholder {
  display:flex; flex-direction:column; align-items:center; justify-content:center;
  gap:6px; padding:24px 12px;
}
.empty-icon { font-size:32px; color:#D1CBBE; }
.empty-text { font-size:12px; font-weight:600; color:#9B9388; }
.empty-hint { font-size:10px; color:#C4BCB0; text-align:center; }
.cover-progress { margin-top:6px; }
.cover-remove-btn {
  display:flex; align-items:center; justify-content:center; gap:4px;
  font-size:12px; color:#C77D4A; cursor:pointer;
  padding:7px; border-radius:8px; transition:all 0.2s ease;
  margin-top:4px;
  font-weight:500;
}
.cover-remove-btn:hover { background:rgba(199,125,74,0.1); }

/* 表单右栏 */
.form-right { flex:1; min-width:0; }

/* 分组容器 */
.form-group { margin-bottom:22px; }
.form-group:last-child { margin-bottom:0; }

/* 编号式分组标题 */
.form-group-header {
  display:flex; align-items:center; gap:10px;
  margin-bottom:16px;
}
.fg-num {
  font-size:13px; font-weight:800; color:#D4A574;
  font-family:'Georgia',serif; letter-spacing:0.5px;
  min-width:22px;
}
.fg-label {
  font-size:15px; font-weight:700; color:#1A1A2E;
  letter-spacing:0.3px;
}
.fg-line {
  flex:1; height:1px;
  background:linear-gradient(90deg,#ECE7DE,transparent);
}

/* 分组内容区 */
.form-group-body { padding-left:2px; }

/* 表单输入框美化 */
.book-form :deep(.el-form-item) { margin-bottom:18px; }
.book-form :deep(.el-form-item__label) { font-weight:600; color:#4A4540; font-size:13px; }
.book-form :deep(.el-input__wrapper) {
  border-radius:8px;
  box-shadow:0 0 0 1px #ECE7DE inset;
  transition:all 0.2s ease;
  background:#fff;
}
.book-form :deep(.el-input__wrapper:hover) { box-shadow:0 0 0 1px #1B4332 inset; }
.book-form :deep(.el-input__wrapper.is-focus) { box-shadow:0 0 0 1px #1B4332 inset, 0 0 0 3px rgba(27,67,50,0.1); }
.book-form :deep(.el-textarea__inner) {
  border-radius:8px;
  box-shadow:0 0 0 1px #ECE7DE inset;
  transition:all 0.2s ease;
  font-family:inherit;
  background:#fff;
}
.book-form :deep(.el-textarea__inner:focus) { box-shadow:0 0 0 1px #1B4332 inset, 0 0 0 3px rgba(27,67,50,0.1); }
.book-form :deep(.el-select .el-input__wrapper) { border-radius:8px; }
.book-form :deep(.el-date-editor.el-input__wrapper) { border-radius:8px; }
.book-form :deep(.el-input-number .el-input__wrapper) { border-radius:8px; }

/* 底部按钮 */
.dialog-footer {
  display:flex; justify-content:flex-end; gap:10px;
  padding:14px 28px;
  background:#fff;
  border-top:1px solid #ECE7DE;
  flex-shrink:0;
}
.dialog-footer .el-button { border-radius:8px; padding:9px 24px; font-weight:600; }
.dialog-footer .el-button--primary {
  background:linear-gradient(135deg,#1B4332,#2D5F4E);
  border:none;
}
.dialog-footer .el-button--primary:hover {
  background:linear-gradient(135deg,#2D5F4E,#3A7B6A);
  box-shadow:0 6px 16px rgba(27,67,50,0.3);
}

/* ===== 响应式 ===== */
@media (max-width:1300px) {
  .search-grid { grid-template-columns:repeat(2,1fr); }
  .stats-bar { flex-wrap:wrap; gap:12px; }
  .stat-divider { display:none; }
  .stat-item { flex:0 0 calc(50% - 6px); }
}
@media (max-width:900px) {
  .search-grid { grid-template-columns:1fr; }
  .grid-wrapper { grid-template-columns:repeat(auto-fill,minmax(320px,1fr)); gap:14px; }
  .card-cover { width:110px; }
  .detail-body { flex-direction:column; gap:16px; padding:20px; }
  .detail-col-left { width:100%; max-width:180px; margin:0 auto; }
  .detail-col-right { width:100%; }
  .info-grid { grid-template-columns:1fr; }
  .dialog-body { flex-direction:column; padding:20px; }
  .form-left { width:100%; max-width:180px; margin:0 auto; }
  .cover-upload-card { position:static; }
  .list-item { flex-direction:column; align-items:flex-start; }
  .list-actions { width:100%; }
}

/* ===== 批量导入弹窗内部 ===== */
.import-root { display:flex; flex-direction:column; height:100%; background:#FAF8F5; }
.import-header { display:flex; justify-content:space-between; align-items:center; padding:18px 28px; background:#F0EDE7; border-bottom:1px solid #ECE7DE; flex-shrink:0; }
.ih-left { display:flex; align-items:center; gap:14px; }
.ih-badge { width:40px; height:40px; border-radius:12px; background:linear-gradient(135deg,#C77D4A,#D4A574); display:flex; align-items:center; justify-content:center; color:#fff; font-size:20px; box-shadow:0 4px 12px rgba(199,125,74,0.25); }
.ih-titles { display:flex; flex-direction:column; gap:1px; }
.ih-title { font-size:17px; font-weight:800; color:#1A1A2E; letter-spacing:0.5px; }
.ih-subtitle { font-size:10px; font-weight:500; color:#B8AFA0; letter-spacing:1.5px; text-transform:uppercase; }
.ih-close { width:36px; height:36px; border-radius:50%; display:flex; align-items:center; justify-content:center; cursor:pointer; color:#9B9388; background:#F5F2EC; transition:all 0.25s; font-size:16px; }
.ih-close:hover { background:#E07A5F; color:#fff; transform:rotate(90deg); }
.import-body { flex:1; overflow-y:auto; padding:20px 28px; }
.import-type-cards { display:flex; gap:14px; margin-bottom:18px; }
.type-card {
  flex:1; display:flex; align-items:center; gap:12px;
  padding:16px; border-radius:12px; cursor:pointer;
  border:2px solid #ECE7DE; background:#fff;
  transition:all 0.25s ease; position:relative;
}
.type-card:hover { border-color:#D4A574; box-shadow:0 6px 16px rgba(199,125,74,0.1); }
.type-card.active { border-color:#C77D4A; background:linear-gradient(135deg,#FFF8F0,#FAF8F5); box-shadow:0 6px 18px rgba(199,125,74,0.15); }
.type-card-icon { width:44px; height:44px; border-radius:10px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
.book-icon { background:linear-gradient(135deg,#2D5F4E,#3A7B6A); color:#fff; }
.cover-icon { background:linear-gradient(135deg,#C77D4A,#D4A574); color:#fff; }
.type-card-text { display:flex; flex-direction:column; gap:2px; flex:1; }
.type-card-title { font-size:15px; font-weight:700; color:#1A1A2E; }
.type-card-desc { font-size:12px; color:#9B9388; }
.type-card-check { position:absolute; top:12px; right:12px; font-size:18px; color:#C77D4A; }
.import-desc-box {
  display:flex; align-items:flex-start; gap:10px;
  padding:14px 16px; background:#fff; border-radius:10px;
  border:1px solid #ECE7DE; margin-bottom:18px;
}
.desc-icon { font-size:18px; color:#D4A574; flex-shrink:0; margin-top:1px; }
.desc-content { flex:1; }
.desc-content b { font-size:13px; color:#1A1A2E; }
.desc-content p { font-size:12px; color:#6b7280; margin:4px 0 0; line-height:1.5; }
.desc-content code { background:#FAF8F5; padding:1px 6px; border-radius:4px; font-family:monospace; color:#C77D4A; border:1px solid #ECE7DE; }
.desc-download-btn { flex-shrink:0; font-weight:600; }
.import-mode-row { display:flex; align-items:center; gap:12px; margin-bottom:18px; }
.mode-label { font-size:13px; font-weight:600; color:#4A4540; }
.file-drop-zone {
  border:2px dashed #D1CBBE; border-radius:12px; padding:32px 20px;
  cursor:pointer; background:#fff; transition:all 0.25s ease;
  text-align:center; margin-bottom:18px;
}
.file-drop-zone:hover { border-color:#C77D4A; background:#FFF8F0; box-shadow:0 6px 16px rgba(199,125,74,0.08); }
.file-empty-icon { width:64px; height:64px; margin:0 auto 12px; border-radius:16px; background:linear-gradient(135deg,#C77D4A,#D4A574); display:flex; align-items:center; justify-content:center; color:#fff; box-shadow:0 6px 14px rgba(199,125,74,0.22); }
.file-empty-title { font-size:14px; font-weight:700; color:#1A1A2E; margin-bottom:4px; }
.file-empty-hint { font-size:12px; color:#9B9388; }
.file-selected-info { display:flex; align-items:center; gap:12px; justify-content:center; }
.file-selected-icon { color:#C77D4A; }
.file-selected-name { font-size:14px; font-weight:600; color:#1A1A2E; }
.file-selected-size { font-size:12px; color:#9B9388; }
.progress-section { background:#fff; border:1px solid #ECE7DE; border-radius:12px; padding:16px; }
.progress-top { display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:12px; flex-wrap:wrap; }
.progress-status { font-size:14px; font-weight:700; color:#1A1A2E; display:flex; align-items:center; gap:6px; }
.progress-task-type { font-size:12px; font-weight:600; color:#3A7B6A; background:#E8F3EF; padding:3px 10px; border-radius:10px; }
.progress-counts { display:flex; gap:14px; align-items:center; }
.pc-ok { font-size:13px; font-weight:600; color:#40916c; }
.pc-err { font-size:13px; font-weight:600; color:#E07A5F; }
.pc-total { font-size:12px; font-weight:500; color:#9B9388; }
.progress-time { margin-top:10px; display:flex; gap:14px; flex-wrap:wrap; font-size:12px; color:#9B9388; align-items:center; }
.progress-time .el-icon { vertical-align:-2px; margin-right:3px; }
.pt-dur { color:#3A7B6A; font-weight:600; }
.progress-error { margin-top:10px; padding:10px 12px; background:#FDF1EF; border-radius:8px; color:#E07A5F; font-size:13px; display:flex; align-items:flex-start; gap:6px; }
.fail-detail { margin-top:14px; }
.fail-detail-title { font-size:13px; font-weight:700; color:#E07A5F; margin-bottom:8px; }
.import-footer { display:flex; justify-content:flex-end; gap:10px; padding:16px 28px; border-top:1px solid #ECE7DE; flex-shrink:0; background:#FAF8F5; }
.import-start-btn { background:linear-gradient(135deg,#C77D4A,#D4A574) !important; border:none !important; padding:9px 28px; font-weight:600; border-radius:8px; }
.import-start-btn:hover { background:linear-gradient(135deg,#B86A38,#C79863) !important; box-shadow:0 6px 16px rgba(199,125,74,0.3); }
.import-footer .el-button { border-radius:8px; padding:9px 24px; font-weight:600; }
</style>

<!-- =========================================================
     全局样式（针对 teleported 到 body 的弹窗）
     scoped 样式无法穿透到 body 下的节点，必须写在这里

     根因：content-shell 有 backdrop-filter + 动画残留 transform，
     导致 position:fixed 降级。通过 teleported 属性将弹窗传送到
     body 下，绕过 content-shell 的包含块，align-center 即可正常工作。
     这里只做视觉微调。
     ========================================================= -->
<style>
/* ---- 详情弹窗 ---- */
/* align-center 在当前版本未生效，手动补上 overlay-dialog 的 flex 居中。
   v-show 控制 .el-overlay 的 display:none，不影响子元素属性。 */
.book-detail-modal.el-overlay-dialog,
.book-detail-modal .el-overlay-dialog {
  justify-content: center !important;
  align-items: center !important;
}
.book-detail-modal .el-dialog {
  border-radius: 14px !important;
  overflow: hidden !important;
  height: calc(100vh - 80px) !important;
  max-height: calc(100vh - 80px) !important;
  max-width: calc(100vw - 40px) !important;
  margin: 0 !important;
  display: flex !important;
  flex-direction: column !important;
}
.book-detail-modal .el-dialog__body {
  padding: 0 !important;
  overflow: hidden !important;
  flex: 1 !important;
  min-height: 0 !important;
  display: flex !important;
  flex-direction: column !important;
}

/* ---- 新增/编辑弹窗 ----
   flex 列布局确保 footer 可见 */
.book-form-modal.el-overlay-dialog,
.book-form-modal .el-overlay-dialog {
  justify-content: center !important;
  align-items: center !important;
}
.book-form-modal .el-dialog {
  border-radius: 14px !important;
  overflow: hidden !important;
  max-height: calc(100vh - 40px) !important;
  max-width: calc(100vw - 40px) !important;
  margin: 0 !important;
  display: flex !important;
  flex-direction: column !important;
  background: #FAF8F5 !important;
}
.book-form-modal .el-dialog__header {
  background: #F0EDE7 !important;
  padding: 18px 28px !important;
  margin: 0 !important;
  border-bottom: 1px solid #ECE7DE !important;
  flex-shrink: 0 !important;
}
.book-form-modal .el-dialog__title {
  color: #1A1A2E !important;
  font-weight: 800 !important;
  font-size: 17px !important;
  letter-spacing: 0.3px;
}
.book-form-modal .el-dialog__headerbtn .el-dialog__close {
  color: #9B9388 !important;
  font-size: 18px !important;
}
.book-form-modal .el-dialog__headerbtn:hover .el-dialog__close {
  color: #C77D4A !important;
}
.book-form-modal .el-dialog__body {
  padding: 0 !important;
  overflow-y: auto !important;
  flex: 1 !important;
  min-height: 0 !important;
}
.book-form-modal .el-dialog__footer {
  flex-shrink: 0 !important;
  padding: 0 !important;
  --el-fill-color-lighter: #FAF8F5 !important;
  background-color: #FAF8F5 !important;
  border-top: 1px solid #ECE7DE !important;
}
.book-form-modal .el-dialog__footer > *:not(.el-button) {
  background-color: #FAF8F5 !important;
}

/* ===== 目录区块真实内容样式（原 toc-empty 样式保留，新增 toc-body）===== */
.toc-body {
  flex:1;
  background:#fff;
  border-radius:8px;
  border:1px solid #ECE7DE;
  overflow-y:auto;
  max-height:420px;
}
.toc-list {
  list-style:none;
  padding:12px 14px;
  margin:0;
}
.toc-item {
  display:flex;
  gap:10px;
  padding:7px 0;
  border-bottom:1px dashed #F0EDE7;
  font-size:13px;
  line-height:1.5;
  align-items:flex-start;
}
.toc-item:last-child { border-bottom:none; }
.toc-line-num {
  flex-shrink:0;
  width:22px;
  height:22px;
  border-radius:6px;
  background:linear-gradient(135deg,#2D5F4E,#3A7B6A);
  color:#fff;
  font-size:11px;
  font-weight:700;
  display:flex;
  align-items:center;
  justify-content:center;
}
.toc-line-text { color:#374151; word-break:break-all; }

/* ===== 批量导入对话框 ===== */
.import-root { padding: 4px 4px 8px; }
.import-tabs :deep(.el-tabs__item) { font-weight:600; font-size:14px; }
.import-pane-desc {
  display:flex; gap:14px; padding:14px 16px;
  background:linear-gradient(135deg,#F3F9F5,#FAF8F5);
  border-radius:10px; border:1px solid #E8F1EB;
  margin-bottom:16px;
}
.import-pane-desc .el-icon { font-size:26px; flex-shrink:0; margin-top:2px; }
.import-pane-desc b { font-size:14px; color:#1A1A2E; }
.import-pane-desc p { font-size:12px; color:#6b7280; margin:4px 0 0; line-height:1.5; }
.import-pane-desc code {
  background:#fff; padding:1px 6px; border-radius:4px;
  font-family:monospace; color:#C77D4A; border:1px solid #ECE7DE;
}

.import-mode-row {
  display:flex; align-items:center; gap:12px;
  padding:10px 0 14px; border-bottom:1px dashed #ECE7DE;
  margin-bottom:16px;
}
.mode-label { font-size:13px; font-weight:600; color:#4A4540; }

.file-upload-card {
  border:2px dashed #D1CBBE;
  border-radius:12px;
  padding:20px;
  cursor:pointer;
  background:#FAF8F5;
  transition:all 0.25s ease;
  margin-bottom:16px;
}
.file-upload-card:hover { border-color:#2D5F4E; background:#F3F9F5; }
.file-empty { display:flex; flex-direction:column; align-items:center; gap:8px; padding:10px 0; }
.file-empty-icon {
  width:64px; height:64px; border-radius:16px;
  background:linear-gradient(135deg,#2D5F4E,#3A7B6A);
  display:flex; align-items:center; justify-content:center;
  color:#fff; box-shadow:0 6px 14px rgba(45,95,78,0.22);
}
.file-empty-title { font-size:15px; font-weight:700; color:#1A1A2E; }
.file-empty-hint { font-size:12px; color:#9B9388; }
.file-selected { display:flex; align-items:center; gap:14px; padding:6px 0; }
.file-icon {
  width:48px; height:48px; border-radius:10px;
  background:linear-gradient(135deg,#D4A574,#C77D4A);
  display:flex; align-items:center; justify-content:center;
  color:#fff; flex-shrink:0;
}
.file-info { flex:1; display:flex; flex-direction:column; gap:3px; min-width:0; }
.file-name { font-size:14px; font-weight:600; color:#1A1A2E; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.file-size { font-size:12px; color:#9B9388; }

.progress-card {
  background:#fff; border:1px solid #ECE7DE; border-radius:12px;
  padding:14px 16px;
}
.progress-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; }
.ph-left { display:flex; align-items:center; gap:14px; }
.ph-label { font-size:13px; font-weight:700; color:#1A1A2E; display:flex; align-items:center; gap:5px; }
.ph-taskid { font-size:11px; color:#A89F90; font-family:monospace; background:#F5F2EC; padding:2px 8px; border-radius:6px; }
.ph-right { display:flex; gap:14px; }
.ph-count { font-size:13px; font-weight:600; display:flex; align-items:center; gap:4px; }
.ph-count.ok { color:#40916c; }
.ph-count.err { color:#E07A5F; }
.import-progress :deep(.el-progress__text) { font-weight:700; }
.progress-error {
  margin-top:10px; padding:10px 12px;
  background:#FDF1EF; border-radius:8px; color:#E07A5F;
  font-size:13px; display:flex; align-items:flex-start; gap:6px;
}
.fail-detail { margin-top:14px; }
.fail-detail-header {
  font-size:13px; font-weight:700; color:#E07A5F;
  margin-bottom:8px; display:flex; align-items:center; gap:5px;
}

/* 导入对话框全局样式（teleported 到 body） */
.book-import-modal.el-overlay-dialog,
.book-import-modal .el-overlay-dialog {
  justify-content: center !important;
  align-items: center !important;
}
.book-import-modal .el-dialog {
  border-radius: 14px !important;
  overflow: hidden !important;
  height: calc(100vh - 80px) !important;
  max-height: calc(100vh - 80px) !important;
  max-width: calc(100vw - 40px) !important;
  margin: 0 !important;
  display: flex !important;
  flex-direction: column !important;
}
.book-import-modal .el-dialog__body {
  padding: 0 !important;
  overflow: hidden !important;
  flex: 1 !important;
  min-height: 0 !important;
  display: flex !important;
  flex-direction: column !important;
}
.book-import-modal .el-dialog__footer {
  flex-shrink: 0 !important;
  padding: 0 !important;
}
</style>