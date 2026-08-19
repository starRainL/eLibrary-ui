import {useUserStore} from "@/stores/user.js";

/**
 * v-permission 自定义指令
 *
 * 【作用】
 * 控制按钮/元素的显示与隐藏
 * 如果当前用户没有指定权限，则从 DOM 中移除该元素
 *
 * 【用法】
 * <el-button v-permission="'book:add'">新增图书</el-button>
 *
 * 当用户没有 book:add 权限时，该按钮会被隐藏
 *
 * 【为什么用指令而不是 v-if？】
 * 1. 代码更简洁
 * 2. 复用性好
 * 3. 逻辑集中管理
 */

export const permission = {
    mounted(el,binding){
        const permissionCode = binding.value
        if(!permissionCode) return

        const userStore = useUserStore()
        if(!userStore.hasPermission(permissionCode)){
            el.parentNode && el.parentNode.removeChild(el)
        }
    }
}