import request from "@/utils/request.js";

/**
 * 好友管理 API
 * ---------------------------------------------------------------
 * 对应后端 FriendController + FriendRequestController
 * 接口路径前缀：/friend（好友关系）+ /friend/request（好友申请）
 * ---------------------------------------------------------------
 */
export const friendAPI = {

    /* ========== 好友关系 ========== */

    /**
     * 查询我的好友列表
     * GET /friend/my
     * @returns {Promise<Array>} FriendVO 列表
     */
    listMyFriends: () => request.get('/friend/my'),

    /**
     * 修改好友备注
     * PUT /friend/remark
     * @param {Object} data { friendId, remark }
     */
    updateRemark: (data) => request.put('/friend/remark', data),

    /**
     * 删除好友
     * DELETE /friend/{friendId}
     * @param {number} friendId 好友关系记录ID
     */
    removeFriend: (friendId) => request.delete(`/friend/${friendId}`),

    /**
     * 检查是否已是好友
     * GET /friend/check/{friendId}
     * @param {number} friendId 对方用户ID
     * @returns {Promise<boolean>}
     */
    isFriend: (friendId) => request.get(`/friend/check/${friendId}`),

    /* ========== 好友申请 ========== */

    /**
     * 发送好友申请
     * POST /friend/request
     * @param {Object} data { toUserId, message }
     */
    sendRequest: (data) => request.post('/friend/request', data),

    /**
     * 查询我收到的申请
     * GET /friend/request/incoming
     * @returns {Promise<Array>} FriendRequestVO 列表
     */
    listIncomingRequests: () => request.get('/friend/request/incoming'),

    /**
     * 查询我发出的申请
     * GET /friend/request/outgoing
     * @returns {Promise<Array>} FriendRequestVO 列表
     */
    listOutgoingRequests: () => request.get('/friend/request/outgoing'),

    /**
     * 同意好友申请
     * PUT /friend/request/{requestId}/accept
     * @param {number} requestId 申请记录ID
     */
    acceptRequest: (requestId) => request.put(`/friend/request/${requestId}/accept`),

    /**
     * 拒绝好友申请
     * PUT /friend/request/{requestId}/reject
     * @param {number} requestId 申请记录ID
     */
    rejectRequest: (requestId) => request.put(`/friend/request/${requestId}/reject`),

    /**
     * 取消好友申请
     * PUT /friend/request/{requestId}/cancel
     * @param {number} requestId 申请记录ID
     */
    cancelRequest: (requestId) => request.put(`/friend/request/${requestId}/cancel`)
}