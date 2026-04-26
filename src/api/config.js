/**
 * API 配置
 * 开发环境：使用 Vite 代理，请求 /api 会被转发到 target
 * 生产环境：需配置实际后端地址，可在此修改或通过环境变量注入
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'
