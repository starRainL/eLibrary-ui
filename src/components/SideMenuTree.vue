<template>
  <template v-for="item in list" :key="item.id">
    <!--
      有子菜单 → 可展开容器（递归）
      注意：el-sub-menu 的 index 必须唯一且是字符串
      分类容器没有 path，用 String(id)；菜单如果有子项也用 id，避免重复
    -->
    <el-sub-menu
        v-if="item.children && item.children.length > 0"
        :index="String(item.id)">
      <template #title>
        <el-icon v-if="item.icon"><component :is="item.icon"/></el-icon>
        <span>{{ item.permissionName }}</span>
      </template>
      <!-- 递归：自己调用自己，把 children 传进去 → 支持任意层级 -->
      <SideMenuTree :list="item.children" />
    </el-sub-menu>

    <!-- 无子菜单 → 叶子菜单项（可跳转） -->
    <el-menu-item v-else :index="item.path">
      <el-icon v-if="item.icon"><component :is="item.icon"/></el-icon>
      <template #title>{{ item.permissionName }}</template>
    </el-menu-item>
  </template>
</template>

<script>
/**
 * 递归侧边栏菜单组件
 * 为什么要单独抽成组件？
 *   - Layout.vue 的 <script setup> 没有显式 name，模板内无法通过组件名递归调用自身
 *   - 把"渲染菜单项"的职责独立出来，Layout.vue 只负责外层的 <el-menu> 包裹
 */
export default {
  name: 'SideMenuTree',   // ⚠️ 必须声明 name，模板里的 <SideMenuTree /> 才能找到自身
  props: {
    list: {
      type: Array,
      required: true,
      default: () => []
    }
  }
}
</script>