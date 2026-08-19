import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import { zhCn } from 'element-plus/es/locales.mjs'
import {createPinia} from "pinia";
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import {permission} from '@/directives/permission.js'

const app = createApp(App)

// 全局注册图标组件
for(const [key,component] of Object.entries(ElementPlusIconsVue)){
    app.component(key,component)
}

// 注册后可以在模板中使用 v-permission="'book:add'"
app.directive('permission',permission)

// 注册 Pinia（状态管理）
app.use(createPinia())

// 注册路由
app.use(router)

app.use(ElementPlus,{locale:zhCn})

app.mount('#app')
