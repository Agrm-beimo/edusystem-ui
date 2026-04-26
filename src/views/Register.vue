<template>
  <div class="auth-page">
    <AppHeader />
    <div class="auth-container">
      <div class="auth-card">
        <h1 class="title">注册</h1>
        <p class="subtitle">创建新账户，开启智能教育咨询服务</p>
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          class="auth-form"
        >
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" size="large" clearable />
          </el-form-item>
          <el-form-item label="邮箱" prop="email">
            <el-input v-model="form.email" placeholder="请输入邮箱" size="large" clearable />
          </el-form-item>
          <el-form-item label="邮箱验证码" prop="emailCaptcha">
            <div class="code-input-wrap">
              <el-input
                v-model="form.emailCaptcha"
                placeholder="请输入6位验证码"
                size="large"
                maxlength="6"
                show-word-limit
                style="flex: 1"
              />
              <el-button
                type="primary"
                size="large"
                :loading="codeLoading"
                :disabled="countdown > 0"
                @click="sendEmailCode"
              >
                {{ countdown > 0 ? `${countdown}s 后重试` : '获取验证码' }}
              </el-button>
            </div>
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入密码（至少6位）"
              size="large"
              show-password
            />
          </el-form-item>
          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input
              v-model="form.confirmPassword"
              type="password"
              placeholder="请再次输入密码"
              size="large"
              show-password
            />
          </el-form-item>
          <el-form-item label="身份" prop="userType">
            <el-select v-model="form.userType" placeholder="请选择身份" size="large" style="width: 100%">
              <el-option label="学生" value="STUDENT" />
              <el-option label="家长" value="PARENT" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button
              type="primary"
              size="large"
              class="submit-btn"
              :loading="loading"
              @click="handleRegister"
            >
              注册
            </el-button>
          </el-form-item>
        </el-form>
        <p class="footer-text">
          已有账户？
          <router-link to="/login">立即登录</router-link>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import request from '@/api'
import AppHeader from '@/components/AppHeader.vue'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()

const formRef = ref(null)
const loading = ref(false)
const codeLoading = ref(false)
const countdown = ref(0)
let countdownTimer = null

const form = reactive({
  username: '',
  email: '',
  emailCaptcha: '',
  password: '',
  confirmPassword: '',
  userType: ''
})

/** 发送邮箱验证码 */
async function sendEmailCode() {
  if (!form.email) {
    ElMessage.warning('请先输入邮箱')
    return
  }
  const emailRule = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRule.test(form.email)) {
    ElMessage.warning('请输入正确的邮箱格式')
    return
  }
  codeLoading.value = true
  try {
    const res = await request.post('/user/sendEmailCode', null, {
      params: { email: form.email }
    })
    //如果code不是200，则提示错误
    if (res.code !== 200) {
      ElMessage.error(res.message)
      return
    }
    ElMessage.success('验证码已发送至您的邮箱')
    countdown.value = 60
    countdownTimer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0 && countdownTimer) {
        clearInterval(countdownTimer)
        countdownTimer = null
      }
    }, 1000)
  } catch (e) {
    ElMessage.error(e.response?.data?.message || e.message || '发送失败')
  } finally {
    codeLoading.value = false
  }
}

const validatePass = (rule, value, callback) => {
  if (value !== form.password) callback(new Error('两次输入的密码不一致'))
  else callback()
}

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ],
  emailCaptcha: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    { len: 6, message: '验证码为6位', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    { validator: validatePass, trigger: 'blur' }
  ],
  userType: [{ required: true, message: '请选择身份', trigger: 'change' }]
}

async function handleRegister() {
  await formRef.value?.validate()
  loading.value = true
  try {
    const res = await userStore.register(form)
    //如果code不是200，则提示错误
    if (res.code !== 200) {
      ElMessage.error(res.message)
      return
    }
    ElMessage.success('注册成功，请登录')
    router.push('/login')
  } catch (e) {
    if (e.response?.status === 404 || e.code === 'ERR_NETWORK') {
      ElMessage.success('模拟注册成功，请登录')
      router.push('/login')
    } else {
      ElMessage.error(e.response?.data?.message || e.message || '注册失败')
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.auth-container {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

.auth-card {
  width: 100%;
  max-width: 400px;
  padding: 40px;
  background: var(--color-bg-elevated);
  border-radius: var(--radius);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-md);
}

.title {
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 8px;
  color: var(--color-text);
}

.subtitle {
  color: var(--color-text-secondary);
  font-size: 14px;
  margin-bottom: 32px;
}

.auth-form :deep(.el-form-item) {
  margin-bottom: 20px;
}

.code-input-wrap {
  display: flex;
  gap: 12px;
  width: 100%;
}

.code-input-wrap .el-input {
  flex: 1;
}

.submit-btn {
  width: 100%;
}

.footer-text {
  text-align: center;
  font-size: 14px;
  color: var(--color-text-secondary);
  margin-top: 20px;
}

.footer-text a {
  color: var(--color-primary);
}
</style>
