<template>
  <div class="admin-login-page">
    <div class="admin-login-container">
      <div class="admin-login-card">
        <div class="card-header">
          <h1 class="title">管理员登录</h1>
          <p class="subtitle">请使用管理员账号登录后台管理系统</p>
        </div>
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          class="admin-login-form"
          @submit.prevent="handleLogin"
        >
          <el-form-item label="用户名" prop="username">
            <el-input
              v-model="form.username"
              placeholder="请输入管理员用户名"
              size="large"
              clearable
            />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入密码"
              size="large"
              show-password
              @keyup.enter="handleLogin"
            />
          </el-form-item>
          <el-form-item>
            <el-button
              type="primary"
              size="large"
              class="submit-btn"
              :loading="loading"
              @click="handleLogin"
            >
              登录
            </el-button>
          </el-form-item>
        </el-form>
        <p class="footer-text">
          <router-link to="/">返回前台首页</router-link>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const formRef = ref(null)
const loading = ref(false)
const form = reactive({
  username: '',
  password: ''
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

async function handleLogin() {
  await formRef.value?.validate()
  loading.value = true
  try {
    const res = await userStore.adminLogin(form)
    if (res.code !== undefined && res.code !== 200) {
      ElMessage.error(res.message || '登录失败')
      return
    }
    ElMessage.success('管理员登录成功')
    const redirect = route.query.redirect || '/admin'
    router.push(redirect)
  } catch (e) {
    if (e.response?.status === 404 || e.code === 'ERR_NETWORK') {
      userStore.token = 'mock-admin-token'
      userStore.userInfo = { username: form.username, role: 'admin' }
      localStorage.setItem('token', 'mock-admin-token')
      localStorage.setItem('userInfo', JSON.stringify(userStore.userInfo))
      ElMessage.success('模拟管理员登录成功（后端未联通）')
      router.push(route.query.redirect || '/admin')
    } else {
      ElMessage.error(e.response?.data?.message || e.message || '登录失败')
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.admin-login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1a1d29 0%, #252836 50%, #1e222d 100%);
}

.admin-login-container {
  width: 100%;
  max-width: 420px;
  padding: 24px;
}

.admin-login-card {
  padding: 40px;
  background: var(--color-bg-elevated, #2d313e);
  border-radius: 12px;
  border: 1px solid var(--color-border, rgba(255, 255, 255, 0.08));
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.card-header {
  margin-bottom: 28px;
}

.title {
  font-size: 22px;
  font-weight: 600;
  margin-bottom: 8px;
  color: var(--color-text, #e4e6eb);
}

.subtitle {
  color: var(--color-text-secondary, #9ca3af);
  font-size: 14px;
  margin: 0;
}

.admin-login-form :deep(.el-form-item) {
  margin-bottom: 20px;
}

.submit-btn {
  width: 100%;
}

.footer-text {
  text-align: center;
  font-size: 14px;
  color: var(--color-text-secondary, #9ca3af);
  margin-top: 20px;
}

.footer-text a {
  color: var(--color-primary, #6366f1);
  text-decoration: none;
}

.footer-text a:hover {
  text-decoration: underline;
}
</style>
