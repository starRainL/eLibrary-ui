import request from "@/utils/request.js";

/**
 * 角色管理 API
 */
export const roleAPI = {

    /**
     * 查询所有角色（含权限信息，列表展示用）
     */
    list: () => request.get('/role/list'),

    /**
     * 根据ID查询角色详情（含权限树，编辑回显用）
     */
    getById: (id) => request.get(`/role/${id}`),

    /**
     * 新增角色（可同时分配权限）
     */
    save: (data) => request.post('/role', data),

    /**
     * 修改角色（可同时更新权限）
     */
    update: (data) => request.put('/role', data),

    /**
     * 删除角色
     */
    remove: (id) => request.delete(`/role/${id}`)
};
