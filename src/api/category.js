import request from "@/utils/request.js";

/**
 * 分类相关接口
 */
export const categoryAPI = {
    /**
     * 列表查询
     */
    list:(params)=>request.get('/category/list',{params}),

    /**
     * 根据 ID 查询
     */
    getById:(id)=>request.get(`/category/${id}`),

    /**
     * 新增
     */
    save:(data)=>request.post('/category',data),

    /**
     * 更新
     */
    update:(data)=>request.put('/category',data),

    /**
     * 删除
     */
    remove:(id)=>request.delete(`/category/${id}`)
}