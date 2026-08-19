import request from "@/utils/request.js";

/**
 * 权限管理 API
 *
 * 后端接口列表：
 *   GET    /permission/tree     → 查询完整权限树（菜单+按钮，树形结构）
 *   GET    /permission/{id}     → 查询权限详情（编辑回显）
 *   POST   /permission          → 新增权限
 *   PUT    /permission          → 修改权限
 *   DELETE /permission/{id}     → 删除权限
 */

export const permissionAPI = {
    tree:()=>request.get('/permission/tree'),

    save:(data)=>request.post('/permission',data),

    remove:(id)=>request.delete(`/permission/${id}`),

    update:(data)=>request.put('/permission',data),

    getById:(id)=>request.get(`/permission/${id}`)
}