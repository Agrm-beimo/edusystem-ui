<template>
  <div class="home">
    <AppHeader />
    <main class="main">
      <div v-if="!messages.length" class="welcome">
        <h1 class="title">智能教育咨询助手</h1>
        <p class="subtitle">基于知识图谱与大模型，为您提供院校、专业、政策、升学路径等精准咨询服务</p>
        <div class="suggestions">
          <button
            v-for="(s, i) in suggestions"
            :key="i"
            class="suggestion-btn"
            @click="sendMessage(s)"
          >
            {{ s }}
          </button>
        </div>
      </div>
      <div v-else class="chat-area">
        <div
          v-for="(msg, i) in messages"
          :key="i"
          class="message-row"
          :class="msg.role"
        >
          <div class="avatar">
            <el-icon v-if="msg.role === 'user'"><User /></el-icon>
            <span v-else class="ai-avatar">AI</span>
          </div>
          <div class="content">
            <div class="text" v-html="formatMessage(msg.content)"></div>
          </div>
        </div>
        <div v-if="loading" class="message-row assistant">
          <div class="avatar"><span class="ai-avatar">AI</span></div>
          <div class="content">
            <div class="typing">
              <span></span><span></span><span></span>
            </div>
          </div>
        </div>
      </div>
      <div class="input-area">
        <div class="input-wrapper">
          <textarea
            ref="inputRef"
            v-model="inputText"
            placeholder="输入您的问题，如：清华大学计算机专业怎么样？"
            rows="1"
            @keydown.enter.exact.prevent="handleSend"
            @input="autoResize"
          />
          <button class="send-btn" :disabled="!inputText.trim() || loading" @click="handleSend">
            <el-icon><Promotion /></el-icon>
          </button>
        </div>
        <p class="tip">AI 可能产生不准确内容，请谨慎参考</p>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import AppHeader from '@/components/AppHeader.vue'
import { chat } from '@/api'
import { User, Promotion } from '@element-plus/icons-vue'

const inputRef = ref(null)
const inputText = ref('')
const messages = ref([])
const loading = ref(false)

const suggestions = [
  '清华大学计算机专业怎么样？',
  '高考志愿填报有什么技巧？',
  '北京有哪些985高校？',
  '人工智能专业的就业前景如何？'
]

async function sendMessage(text) {
  if (!text?.trim() || loading.value) return
  const question = text.trim()
  inputText.value = ''
  messages.value.push({ role: 'user', content: question })
  loading.value = true
  try {
    // TODO: 对接后端 /api/chat 接口
    const res = await chat({
      userId: JSON.parse(localStorage.getItem("userInfo"))?.id || undefined,
      content: question,
      sessionId: currentConversationId.value || undefined,
      history: messages.value.slice(-10).map((m) => ({ role: m.role, content: m.content })),
      allowPersonalizedContent: false  //TODO 添加按钮，询问用户是否需要个性化支持
    })
    if (res.code !== 200) {
      messages.value.push({
        role: 'assistant',
        content: '抱歉，服务暂时不可用，请稍后重试。错误信息：' + (res.message || '未知错误')
      })
      return
    }
    const answer = res?.data?.chatResponse?.message?.content ?? res?.data?.answer ?? '（接口未联通，请配置后端 API）'
    messages.value.push({ role: 'assistant', content: answer })
    // 如有 conversationId 可保存
    currentConversationId.value = res?.data?.sessionId
  } catch (e) {
    messages.value.push({
      role: 'assistant',
      content: '抱歉，服务暂时不可用，请稍后重试。错误信息：' + (e.message || '未知错误')
    })
  } finally {
    loading.value = false
  }
}

function handleSend() {
  sendMessage(inputText.value)
}

function autoResize() {
  nextTick(() => {
    const ta = inputRef.value
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 200) + 'px'
  })
}

function formatMessage(text) {
  if (!text) return ''
  return text
    .replace(/\n/g, '<br>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
}

const currentConversationId = ref(null)
</script>

<style scoped>
.home {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main {
  flex: 1;
  max-width: 900px;
  margin: 0 auto;
  padding: 24px;
  width: 100%;
  display: flex;
  flex-direction: column;
}

.welcome {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
}

.title {
  font-size: 32px;
  font-weight: 600;
  margin-bottom: 12px;
  color: var(--color-text);
}

.subtitle {
  color: var(--color-text-secondary);
  font-size: 16px;
  margin-bottom: 40px;
  text-align: center;
  max-width: 500px;
}

.suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
}

.suggestion-btn {
  padding: 12px 20px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-bg-elevated);
  color: var(--color-text);
  font-size: 14px;
  cursor: pointer;
  transition: 0.2s;
}

.suggestion-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.chat-area {
  flex: 1;
  overflow-y: auto;
  padding: 20px 0;
}

.message-row {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  max-width: 100%;
}

.message-row.user {
  flex-direction: row-reverse;
}

.message-row .avatar {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--color-border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}

.message-row.user .avatar {
  background: var(--color-primary);
  color: white;
}

.ai-avatar {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-primary);
}

.message-row .content {
  flex: 1;
  min-width: 0;
}

.message-row.user .content {
  display: flex;
  justify-content: flex-end;
}

.message-row .text {
  max-width: 85%;
  padding: 12px 16px;
  border-radius: var(--radius);
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  line-height: 1.7;
}

.message-row.user .text {
  background: var(--color-primary);
  color: white;
  border: none;
}

.message-row .text :deep(code) {
  background: rgba(0,0,0,0.1);
  padding: 2px 6px;
  border-radius: 4px;
}

.input-area {
  padding: 16px 0 24px;
}

.input-wrapper {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  padding: 12px 16px;
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  transition: border-color 0.2s;
}

.input-wrapper:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 2px rgba(16, 163, 127, 0.2);
}

.input-wrapper textarea {
  flex: 1;
  border: none;
  outline: none;
  resize: none;
  font-size: 15px;
  line-height: 1.5;
  background: transparent;
  color: var(--color-text);
  min-height: 24px;
  max-height: 200px;
}

.input-wrapper textarea::placeholder {
  color: var(--color-text-secondary);
}

.send-btn {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  border: none;
  background: var(--color-primary);
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: 0.2s;
}

.send-btn:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.tip {
  margin-top: 8px;
  font-size: 12px;
  color: var(--color-text-secondary);
}

.typing span {
  display: inline-block;
  width: 8px;
  height: 8px;
  background: var(--color-text-secondary);
  border-radius: 50%;
  margin: 0 4px;
  animation: bounce 1.4s infinite ease-in-out;
}

.typing span:nth-child(2) { animation-delay: 0.2s; }
.typing span:nth-child(3) { animation-delay: 0.4s; }

@keyframes bounce {
  0%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-6px); }
}
</style>
