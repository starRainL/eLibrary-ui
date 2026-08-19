import request from "@/utils/request.js";

export const configAPI ={

    /** 查询所有配置 */
    list:()=>request.get('/config/list'),

    /**
     * 新增配置
     */
    add: (data) => request.post('/config', data),

    /**
     * 修改配置值
     */
    update: (data) => request.put('/config', data),

    /**
     * 删除配置
     */
    remove: (id) => request.delete(`/config/${id}`),

    /** 刷新缓存 */
    refresh:()=>request.post('/config/refresh')

}