import { defineStore } from "pinia";
import {ref,computed} from 'vue'
/**
 * 用户状态管理（Pinia）
 *
 * 【作用】
 * 全局保存当前登录用户的 Token 和用户信息，
 * 任何组件都可以通过 useUserStore() 拿到这些数据。
 *
 * 【持久化】
 * token / userInfo / roles / permissions 都同步存到 localStorage，
 * 刷新页面后从 localStorage 恢复，路由守卫再调 /auth/me 拉最新数据覆盖。
 */
export const useUserStore = defineStore('user',
    ()=>{
        // 从 localStorage 初始化，刷新页面后 Token 不丢失
        const token =ref(localStorage.getItem('token') || '')

        const userInfo = ref(JSON.parse(localStorage.getItem('userInfo')||'null'))

        // 角色列表：用户拥有的角色（如 ADMIN、READER）,刷新页面后通过 /auth/me 接口拉取
        const roles = ref(JSON.parse(localStorage.getItem('roles')||'[]'))

        // 权限列表（菜单树形式，含子按钮权限）,后端 /auth/me 返回的就是树形结构
        const permissions = ref(JSON.parse(localStorage.getItem('permissions')||'[]'))

        // 扁平的权限编码集合（Set 结构，用于快速查找）,例如：Set(['book:view', 'book:add', 'category:view', ...]
        const permissionCodes = ref(new Set())

        // ============ Getters（计算属性）============
        // 是否已登录：有 token 就视为已登录
        const isLoggedIn = computed(()=>!!token.value)

        // 是否是管理员：roles 中包含 ADMIN
        const isAdmin = computed(()=>{
            return roles.value.some(role=>role.roleCode==='ADMIN')
        })


        // ============ Actions（方法）============
        /**
         * 设置 token（登录接口只返回 token）
         */
        function setToken(newToken){
            token.value=newToken
            localStorage.setItem('token',newToken)
        }

        /**
         * 设置完整的用户信息（基本信息 + 角色 + 权限）
         * 调完 /auth/me 接口后调用，一次性存入所有用户相关数据
         */
        function setUserInfo(data){
            // 1. 存基本信息（去掉 roles 和 permissions，单独存）
            const {roles:userRoles,permissions:userPerms,...baseInfo}=data
            userInfo.value = baseInfo
            localStorage.setItem('userInfo',JSON.stringify(baseInfo))

            // 2. 存角色列表
            roles.value = userRoles || []
            localStorage.setItem('roles',JSON.stringify(userRoles))

            // 3. 存权限树（菜单 + 按钮，树形结构）
            permissions.value = userPerms || []
            localStorage.setItem('permissions',JSON.stringify(userPerms))

            // 4. 提取扁平化成 permissionCode Set
            extractPermissionCodes(userPerms || [])
        }

        /**
         * 从权限树中提取所有 permissionCode，存入 Set
         * @param {Array} permList 权限列表（树形）
         */
        function extractPermissionCodes(permList){
            const codes = new Set()

            function walk(list){
                for(const item of list){
                    if(item.permissionCode){
                        codes.add(item.permissionCode)
                    }
                    if(item.children && item.children.length>0){
                        walk(item.children)
                    }
                }
            }

            walk(permList)
            permissionCodes.value = codes
        }

        function hasPermission(code){
            return permissionCodes.value.has(code)
        }

        /**
         * 只更新 userInfo 的部分字段（修改个人信息后用）
         * 比如用户只改了昵称，就只更新昵称，不要覆盖其他字段
         */
        function updateUserInfo(partialInfo){
            if(userInfo.value){
                // 用 Object.assign 合并：旧字段保留，新字段覆盖
                userInfo.value = { ...userInfo.value, ...partialInfo }
                localStorage.setItem('userInfo', JSON.stringify(userInfo.value))
            }
        }

        /**
         * 清除登录信息：退出登录或 Token 失效时调用
         */
        function clearUser(){
            token.value='';
            userInfo.value=null
            roles.value=[]
            permissions.value=[]
            permissionCodes.value=new Set()
            localStorage.removeItem('token')
            localStorage.removeItem('userInfo')
            localStorage.removeItem('roles')
            localStorage.removeItem('permissions')
        }

        return{
            token,
            userInfo,
            roles,
            permissions,
            permissionCodes,
            isLoggedIn,
            isAdmin,
            setToken,
            setUserInfo,
            hasPermission,
            clearUser,
            extractPermissionCodes,
            updateUserInfo
        }

    }
)