import request from "@/utils/request.js";

/**
 * 聊天会话 API
 * ---------------------------------------------------------------
 * 对应后端 ChatController
 * 接口路径前缀：/chat
 *
 * 说明：
 *   - 实时消息发送推荐走 STOMP（/app/chat/sendMessage）
 *   - HTTP 接口作为兜底（不支持 STOMP 或重试场景）
 * ---------------------------------------------------------------
 */
export const chatAPI = {

    /* ========== 会话列表 ========== */

    /**
     * 我的活跃会话列表
     * GET /chat/sessions/active
     * @returns {Promise<Array>} ChatSessionVO 列表
     */
    listActiveSessions: () => request.get('/chat/sessions/active'),

    /**
     * 我的历史会话列表（已关闭）
     * GET /chat/sessions/history
     * @returns {Promise<Array>} ChatSessionVO 列表
     */
    listHistorySessions: () => request.get('/chat/sessions/history'),

    /**
     * 创建/复用私聊会话
     * POST /chat/sessions/private/{friendId}
     * @param {number} friendId 好友用户ID
     * @returns {Promise<Object>} ChatSessionVO
     */
    createPrivateSession: (friendId) => request.post(`/chat/sessions/private/${friendId}`),

    /* ========== 消息 ========== */

    /**
     * 分页查询历史消息（游标分页）
     * GET /chat/sessions/{sessionId}/messages
     * @param {number} sessionId 会话ID
     * @param {Object} params { beforeId?, pageSize? }
     * @returns {Promise<Array>} ChatMessageVO 列表（按时间正序）
     */
    listMessages: (sessionId, params = {}) => {
        return request.get(`/chat/sessions/${sessionId}/messages`, { params })
    },

    /**
     * HTTP 发送消息（STOMP 兜底方案）
     * POST /chat/message
     * @param {Object} data { sessionId, content }
     * @returns {Promise<Object>} ChatMessageVO
     */
    sendMessage: (data) => request.post('/chat/message', data),

    /* ========== 会话操作 ========== */

    /**
     * 标记会话已读（清零未读数）
     * PUT /chat/sessions/{sessionId}/read
     * @param {number} sessionId
     */
    markAsRead: (sessionId) => request.put(`/chat/sessions/${sessionId}/read`),

    /**
     * 关闭会话
     * PUT /chat/sessions/{sessionId}/close
     * @param {number} sessionId
     */
    closeSession: (sessionId) => request.put(`/chat/sessions/${sessionId}/close`),

    /**
     * 撤回消息
     * PUT /chat/message/{messageId}/withdraw
     * @param {number} messageId
     */
    withdrawMessage: (messageId) => request.put(`/chat/message/${messageId}/withdraw`)
}