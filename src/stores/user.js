import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as apiLogin, adminLogin as apiAdminLogin, register as apiRegister, getUserInfo, logout as apiLogout } from '@/api'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '')
  const userInfo = ref(JSON.parse(localStorage.getItem('userInfo') || 'null'))

  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => userInfo.value?.role === 'admin')

  async function login(credentials) {
    const res = await apiLogin(credentials)
    token.value = res.token || res.data?.token
    userInfo.value = res.userInfo || res.data?.userInfo
    localStorage.setItem('token', token.value)
    localStorage.setItem('userInfo', JSON.stringify(userInfo.value))
    return res
  }

  /** 管理员登录（用户名+密码），登录后 userInfo.role 为 ADMIN */
  async function adminLogin(credentials) {
    const res = await apiAdminLogin(credentials)
    token.value = res.token || res.data?.token
    userInfo.value = res.userInfo ?? res.data?.userInfo ?? { username: credentials.username, role: 'admin' }
    if (userInfo.value && userInfo.value.role !== 'admin') {
      userInfo.value = { ...userInfo.value, role: 'admin' }
    }
    localStorage.setItem('token', token.value)
    localStorage.setItem('userInfo', JSON.stringify(userInfo.value))
    return res
  }

  async function register(data) {
    const res = await apiRegister(data)
    return res
  }

  async function fetchUserInfo() {
    if (!token.value) return null
    const res = await getUserInfo()
    userInfo.value = res.user || res.data || res
    localStorage.setItem('userInfo', JSON.stringify(userInfo.value))
    return userInfo.value
  }

  async function logout() {
    const currentToken = token.value
    if (!currentToken) {
      token.value = ''
      userInfo.value = null
      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
      return
    }
    try {
      await apiLogout(currentToken)
      token.value = ''
      userInfo.value = null
      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
    } catch {
      // 请求失败也清除本地状态，提示用户重新登陆
      token.value = ''
      userInfo.value = null
      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
      throw new Error('用户状态异常，请重新登录')
    }
  }

  return {
    token,
    userInfo,
    isLoggedIn,
    isAdmin,
    login,
    adminLogin,
    register,
    fetchUserInfo,
    logout
  }
})
