import request from "@/utils/request.js";
import axios from "axios";
import { useUserStore } from "@/stores/user";
import { ElMessage } from "element-plus";

/**
 * 图书相关接口
 */
export const bookAPI = {
    /**
     * 分页查询
     * @param {Object} params { current, size, title, author, categoryId, status }
     */
    page:(params)=>request.get('/book/page',{params}),

    /**
     * 根据 ID 查询
     */
    getById:(id)=>request.get(`/book/${id}`),

    /**
     * 新增
     */
    save:(data)=>request.post('/book',data),

    /**
     * 更新
     */
    update:(data)=>request.put('/book',data),

    /**
     * 删除
     */
    remove:(id)=>request.delete(`/book/${id}`),

    /**
     * 单本图书封面上传
     */
    uploadCover:(file,isbn)=>{
        const formData = new FormData()
        formData.append('file',file)
        formData.append('isbn',isbn)
        return request({
            url:'/book/cover',
            method: 'post',
            data: formData,
            headers: {'Content-Type':'multipart/form-data'}
        })
    },

    // ============================================================
    // 批量导入（同步，≤20 条/张）
    // ============================================================
    /** 同步导入图书数据（Excel，≤20 条） */
    importBooks:(file)=>{
        const formData = new FormData()
        formData.append('file', file)
        return request({
            url:'/book/import/books',
            method:'post',
            data: formData,
            headers: {'Content-Type':'multipart/form-data'},
            timeout: 60000
        })
    },

    /** 同步导入图书封面（ZIP，≤20 张） */
    importCovers:(file)=>{
        const formData = new FormData()
        formData.append('file', file)
        return request({
            url:'/book/import/covers',
            method:'post',
            data: formData,
            headers: {'Content-Type':'multipart/form-data'},
            timeout: 120000
        })
    },

    // ============================================================
    // 异步导入（大规模，推荐）
    // ============================================================
    /** 异步导入图书数据，立即返回 { taskId } */
    asyncImportBooks:(file)=>{
        const formData = new FormData()
        formData.append('file', file)
        return request({
            url:'/book/async-import/books',
            method:'post',
            data: formData,
            headers: {'Content-Type':'multipart/form-data'},
            timeout: 30000
        })
    },

    /** 异步导入图书封面，立即返回 { taskId } */
    asyncImportCovers:(file)=>{
        const formData = new FormData()
        formData.append('file', file)
        return request({
            url:'/book/async-import/covers',
            method:'post',
            data: formData,
            headers: {'Content-Type':'multipart/form-data'},
            timeout: 30000
        })
    },

    // ============================================================
    // 查询导入进度
    // ============================================================
    /** 查询批量导入进度，返回 { taskId, status, totalItems, successItems, failItems, progress, isRunning, errors } */
    getImportProgress:(taskId)=>request.get(`/book/import/progress/${taskId}`),

    // ============================================================
    // 下载导入模板（独立 axios，绕过统一响应拦截器）
    // ============================================================
    /** 下载图书导入 Excel 模板（仅图书数据导入时使用，封面导入用 ZIP 不需要模板） */
    downloadTemplate: async () => {
        const userStore = useUserStore()
        const headers = {}
        if (userStore.token) {
            headers.Authorization = `Bearer ${userStore.token}`
        }
        try {
            const response = await axios.get('/api/book/import/template', {
                headers,
                responseType: 'blob',
                timeout: 30000
            })
            const disposition = response.headers['content-disposition'] || ''
            let fileName = '图书导入模板.xlsx'
            const fnMatch = disposition.match(/filename=(.+)$/)
            if (fnMatch && fnMatch[1]) {
                try {
                    fileName = decodeURIComponent(fnMatch[1].replace(/"/g, ''))
                } catch (e) { /* decode 失败用默认名 */ }
            }
            const url = window.URL.createObjectURL(new Blob([response.data]))
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', fileName)
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            window.URL.revokeObjectURL(url)
        } catch (error) {
            if (error.response && error.response.data instanceof Blob) {
                try {
                    const text = await error.response.data.text()
                    const json = JSON.parse(text)
                    ElMessage.error(json.msg || '下载模板失败')
                } catch (_) {
                    ElMessage.error('下载模板失败（文件格式错误）')
                }
            } else {
                ElMessage.error('网络异常，模板下载失败')
            }
            throw error
        }
    }
}
