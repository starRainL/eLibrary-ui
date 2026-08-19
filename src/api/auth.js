import request from "@/utils/request.js";

/**
 * 认证相关接口
 */
export const authAPI = {
    /**
     * 登录
     * @param {Object} data { username, password }
     */
    login:(data)=>request.post('/auth/login',data),

    /**
     * 注册
     * @param {Object} data { username, password, confirmPassword }
     */
    register:(data)=>request.post('/auth/register',data),

    /**
     * 获取当前登录用户信息
     */
    getCurrentUser:()=>request.get('/auth/me'),

    /*
    * 退出登录
    */
    logout:()=>request.post('/auth/logout'),

    /**
     * 获取 WebSocket 建连用的一次性 ticket
     * 返回 { ticket: 'xxx' }
     */
    getWsTicket:()=>request.get('/auth/ws-ticket')
}