import { useUserStore } from '@/stores/user'
import {ElMessage} from 'element-plus'
import axios from 'axios'
import router from '@/router'

// 创建 axios 实例
const request = axios.create({
    baseURL:'/api',     // 走 Vite 代理，Vite识别到/api去除后转发到 http://localhost:8080
    timeout:10000
})

const whiteList = [
    '/login',
    '/register'
]

// ===================== 请求拦截器 =====================
// 每次请求发送前执行
request.interceptors.request.use(
    (config)=>{

        const isWhiteList = whiteList.some(path=>config.url===path)
        // 从 Pinia 拿 Token
        if(!isWhiteList){
            const userStore = useUserStore()
            if(userStore.token){
                // 后端要求格式：Authorization: Bearer <token>
                config.headers.Authorization = `Bearer ${userStore.token}`
            }
        }
        return config
    },
    (error)=>{
        return Promise.reject(error)
    }
)

// ===================== 响应拦截器 =====================
// 后端返回后先到这里，再交给业务代码
request.interceptors.response.use(
    (response)=>{
        // 后端统一返回 R 结构：{ code, msg, data }
        const res = response.data
        if(res.code===200){
            return res.data
        }

        // 401：Token 失效或未登录
        if(res.code===401){
            ElMessage.error(res.msg || "登录已过期，请重新登录")
            const userStore = useUserStore()
            userStore.clearUser()// 清除 Pinia 中的用户信息
            router.push('/login')// 跳转登录页
            return Promise.reject(new Error(res.msg))
        }

        // 其他业务错误（参数错误、资源不存在等）
        ElMessage.error(res.msg || '请求失败')
        return Promise.reject(new Error(res.msg))

    },
    (error)=>{
        // 网络错误 / 后端宕机 / 跨域等
        if(error.response?.status===401){
            ElMessage.error('登录过期，请重新登陆')
            const userStore = useUserStore()
            userStore.clearUser()
            router.push('/login')
        }else{
            ElMessage.error(error.message || '网络异常')
        }
        return Promise.reject(error)
    }


)
export default request