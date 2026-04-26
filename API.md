# 智能教育咨询系统 - 前端 API 对接说明

## 代理配置

开发环境下，`vite.config.js` 已将 `/api` 代理到 `http://localhost:8080`。请确保后端 Java 服务运行在 8080 端口，且接口路径以 `/api` 开头（或根据实际情况调整 proxy 的 `rewrite`）。

## 接口列表（预留）

### 智能咨询

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/chat | 发送咨询问题，请求体 `{ message, conversationId?, history? }`，返回 `{ answer, conversationId? }` |
| GET | /api/conversations | 获取对话列表，query: `page, size` |
| GET | /api/conversations/:id/messages | 获取某次对话的消息列表 |
| POST | /api/conversations | 创建新对话 |
| DELETE | /api/conversations/:id | 删除对话 |

### 用户认证

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/login | 登录，请求体 `{ username, password }`，返回 `{ token, user }` |
| POST | /api/auth/register | 注册，请求体 `{ username, email, password, role }` |
| POST | /api/auth/logout | 退出登录 |
| GET | /api/user/info | 获取当前用户信息 |
| PUT | /api/user/info | 更新用户信息 |
| PUT | /api/user/password | 修改密码 |

### 知识图谱

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/knowledge-graph | 获取图谱数据，query: `nodeType?, keyword?`，返回 `{ nodes, edges }` |
| POST | /api/knowledge-graph/query | 图谱查询 |
| POST | /api/knowledge-graph/add | 知识录入 |
| PUT | /api/knowledge-graph/update | 知识编辑 |
| DELETE | /api/knowledge-graph/:id | 知识删除 |

### 管理后台

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/admin/users | 用户列表，query: `page, size, keyword?` |
| PUT | /api/admin/users/:id | 更新用户 |
| DELETE | /api/admin/users/:id | 删除用户 |
| GET | /api/admin/model-config | 模型配置列表 |
| PUT | /api/admin/model-config/:id | 更新配置 |
| GET | /api/admin/consultation-logs | 咨询日志，query: `page, size, keyword?, startDate?, endDate?` |
| GET | /api/admin/consultation-logs/export | 导出日志 |
| GET | /api/admin/knowledge | 知识列表 |
| GET | /api/admin/permissions | 权限列表 |
| POST | /api/admin/permissions/assign | 分配权限 |

## 请求头

- `Content-Type: application/json`
- `Authorization: Bearer <token>`（登录后自动添加）

## 开发说明

当后端尚未完成时，前端会使用 mock 数据或友好错误提示，便于独立调试。对接时只需确保后端接口路径与上述一致，或修改 `src/api/index.js` 中的路径。
