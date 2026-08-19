import request from "@/utils/request.js";

export const logAPI = {
    page:(params)=>request.get('/log/page',{params}),

    removeById:(id)=>request.delete(`/log/${id}`),

    removeByIdList:(ids)=>request.delete('/log/batch',{data:ids}),

    clear:()=>request.delete('/log/clear')
}