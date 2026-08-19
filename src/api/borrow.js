import request from "@/utils/request.js";

export const borrowAPI = {
    page:(params)=>request.get("/borrow/page",{params}),

    borrow:(data)=>request.post("/borrow",data),

    audit:(data)=>request.post("/borrow/audit",data),

    cancel:(id)=>request.post(`/borrow/cancel/${id}`),

    returnBook:(id)=>request.post(`/borrow/return/${id}`),

    renew:(id)=>request.post(`/borrow/renew/${id}`)
}