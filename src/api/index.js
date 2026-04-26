/**
 * 智能教育咨询系统 - API 接口模块
 * 所有接口均预留，后续对接后端 Java 服务时修改 baseURL 及具体路径
 * 当前使用 mock 数据或空响应，便于前端独立调试
 */

import axios from 'axios'

// API 基础配置 - 开发环境通过 Vite 代理到 localhost:8080
const request = axios.create({
  baseURL: '/api/v1',
  timeout: 300000000000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器 - 添加 token
request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器
request.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
      //window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// ==================== 智能咨询模块 ====================

/** 发送咨询问题，获取 AI 回答（流式/非流式可根据后端实现调整） */
export const chat = (data) => request.post('/chat/ask', data)

/** 获取对话历史列表 */
export const getConversationList = (params) => request.get('/user/conversations', { params })

/** 获取单次对话的完整消息记录 */
export const getConversationMessages = (conversationId) => 
  request.get(`/conversations/${conversationId}/messages`)

/** 创建新对话 */
export const createConversation = () => request.post('/conversations')

/** 删除对话 */
export const deleteConversation = (conversationId) => 
  request.delete(`/conversations/${conversationId}`)

// ==================== 会话（咨询记录）模块 ====================

/**
 * 获取会话列表（咨询记录分页）
 * 期望返回结构：
 * { code, message, data: { page, size, total, record: [...] } }
 */
export const getChatSessionPage = (params) => request.get('/admin/consultationInfo', { params })

export const getChatHistory = (params) => request.get('/user/chatHistory', { params })

/** 获取会话详情（含 title/status/summary 等） */
export const getChatSessionDetail = (sessionId) => request.get(`/chat/${sessionId}`)

/** 获取会话消息列表 */
export const getChatSessionMessages = (sessionId) => request.get(`/chat/messages/${sessionId}`)

/** 删除会话 */
export const deleteChatSession = (sessionId) => request.delete(`/session/${sessionId}`)

/**
 * 会话总结（ACTIVE -> 生成总结并关闭）
 * 接口未创建：此处预留
 */
export const summarizeChatSession = (sessionId) => request.post(`/session/${sessionId}/summarize`)

/**
 * 会话消息反馈（如“有帮助 / 没有帮助”）
 * 接口未创建：此处预留
 */
export const sendChatFeedback = (sessionId, messageIndex, helpful) =>
  request.post('/chat/feedback', {
    sessionId,
    messageIndex,
    helpful
  })

// ==================== 用户管理模块 ====================

/** 用户登录 */
export const login = (data) => request.post('/user/login', data)

/** 用户注册 */
export const register = (data) => request.post('/user/register', data)

/** 退出登录 - 需传入 token 作为请求参数 */
export const logout = (token) =>
  request.post('/user/logout', null, { params: { token } })

/** 获取当前用户信息 */
export const getUserInfo = () => request.get('/user/info')

/** 更新用户信息 */
export const updateUserInfo = (data) => request.put('/user/info', data)

/** 修改密码 */
export const changePassword = (data) => request.put('/user/password', data)

/** 获取学生档案 */
export const getStudentProfile = (params) => request.get('/student/getStudentProfile' , { params })

/** 更新学生档案 */
export const updateStudentProfile = (data) => request.put('/student/updateStudent', data)

// ==================== 知识图谱模块 ====================

/** 获取知识图谱数据（节点、边） */
export const getKnowledgeGraph = (params) => request.get('/graph/graphHome', { params })

/** 知识图谱节点/关系查询 */
export const queryKnowledgeGraph = (data) => request.post('/knowledge-graph/query', data)

/** 知识录入 */
export const addKnowledge = (data) => request.post('/admin/addKGNode', data)

/** 知识编辑 */
export const updateKnowledge = (data) => request.put('/knowledge-graph/update', data)

/** 知识删除 */
export const deleteKnowledge = (id) => request.delete(`/knowledge-graph/${id}`)

// ==================== 后台管理模块 ====================

/** 管理员登录（用户名 + 密码，与前台用户邮箱登录区分） */
export const adminLogin = (data) => request.post('/admin/login', data)

/** 用户管理 - 分页列表 */
export const getAdminUserList = (params) => request.get('/admin/userPage', { params })

/** 用户管理 - 更新用户 */
export const updateAdminUser = (id, data) => request.put(`/admin/users/${id}`, data)

/** 用户管理 - 删除用户 */
export const deleteAdminUser = (id) => request.delete(`/admin/users/${id}`)

/** 用户管理 - 锁定/解锁用户 */
export const lockAdminUser = (id, locked) =>
  request.put(`/admin/changeUserStatus/${id}`, { locked })

/** 模型配置 - 获取配置列表 */
export const getModelConfigList = () => request.get('/ai/model/config')

/** 获取后端可用模型列表（用于新增配置时选择 modelName） */
export const getAvailableModelList = () => request.get('/ai/model/list')

/** 模型配置 - 新增配置 */
export const createModelConfig = (data) => request.post('/ai/model/addConfig', data)

/** 模型配置 - 更新配置 */
export const updateModelConfig = (id, data) => request.put(`/ai/model/updateConfig/${id}`, data)

/** 咨询日志 - 分页列表 */
export const getConsultationLogs = (params) => request.get('/admin/consultation-logs', { params })

/** 咨询日志 - 导出 */
export const exportConsultationLogs = (params) => 
  request.get('/admin/consultation-logs/export', { params, responseType: 'blob' })

/** 知识图谱管理 - 节点/边列表 */
export const getAdminKnowledgeList = (params) => request.get('/admin/showKG', { params })

/** 知识图谱管理 - 获取所有学科门类 */
export const getAllMajorDisciplines = () => request.get('/admin/allMajorDisciplines')

/** 系统权限 - 获取角色权限列表 */
export const getPermissionList = () => request.get('/admin/rolePermissions')

/** 系统权限 - 分配角色权限 */
export const assignRolePermission = (data) => request.post('/admin/permissions/assign', data)

export default request
