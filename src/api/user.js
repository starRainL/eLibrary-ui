import request from "@/utils/request.js";

export const userAPI = {
    /**
     * 新增用户
     * POST /api/user
     */
    save:(data) => request.post('/user',data),

    /**
     * 删除用户
     * DELETE /api/user/{id}
     */
    remove:(id)=>request.delete(`/user/${id}`),

    /**
     * 更新用户
     * PUT /api/user
     */
    update:(data)=>request.put('/user',data),

    /**
     * 根据ID查询用户详情
     * GET /api/user/{id}
     */
    getById:(id)=>request.get(`/user/${id}`),

    /**
     * 分页查询用户列表
     * GET /api/user/page
     */
    page:(params)=>request.get('/user/page', {params}),

    /**
     * 搜索用户（添加好友用，复用分页接口）
     * GET /user/page?username=xxx&size=10
     * @param {string} keyword 用户名关键词
     * @returns {Promise<Object>} PageResult<UserVO>，取 .records 获取用户列表
     */
    searchUsers: (keyword) => request.get('/user/page', { params: { username: keyword, size: 10 } }),

    /**
     * 上传头像文件
     * POST /api/user/avatar
     * Content-Type: multipart/form-data
     * @param {File} file 图片文件对象（来自 <input type="file"> 的 files[0]）
     * @returns {Promise<string>} 返回 COS Key（头像相对路径）
     */
    uploadAvatar:(file)=>{
        const formData = new FormData()
        formData.append('file',file)
        return request({
            url: '/user/avatar',
            method: 'post',
            data: formData,
            headers: { 'Content-Type': 'multipart/form-data' }
        })
    },
    /**
     * 修改个人信息（昵称/手机号/邮箱/密码/头像）
     * PUT /api/user/profile
     */
    updateProfile: (data) => request.put('/user/profile', data),

    /**
     * 获取当前用户个人信息（含带签名的头像URL）
     * GET /api/user/profile
     */
    getProfile: () => request.get('/user/profile')
}