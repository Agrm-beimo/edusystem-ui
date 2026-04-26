<template>
  <div class="home">
    <AppHeader />
    <main class="main">
      <div class="detail-header">
        <div class="title-wrap">
          <h2 class="detail-title">{{ session?.title || '会话详情' }}</h2>
          <el-tag :type="session?.status === 'ACTIVE' ? 'success' : 'info'" size="small">
            {{ session?.status || '-' }}
          </el-tag>
        </div>
        <div class="meta">
          <span>会话ID：{{ sessionId }}</span>
          <span>创建时间：{{ formatTime(session?.createdAt) }}</span>
        </div>
        <el-alert
          v-if="session?.status === 'CLOSED'"
          title="该对话已关闭，仅可查看，无法继续发送消息。"
          type="warning"
          :closable="false"
          show-icon
        />
      </div>

      <div class="chat-area" @click.self="activeFeedbackIndex = null">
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
            <div class="text" @click.stop="msg.role === 'assistant' && handleFeedbackClick(i)">
              <div class="msg-meta">
                <span class="msg-time">{{ formatTime(msg.createdAt) }}</span>
                <span
                  v-if="msg.role === 'assistant' && msg.responseTimeMs != null"
                  class="msg-rt"
                >
                  响应耗时：{{ msg.responseTimeMs / 100000 }}s
                </span>
              </div>
              <div v-html="formatMessage(msg.content)"></div>
            </div>
            <div
              v-if="msg.role === 'assistant' && activeFeedbackIndex === i"
              class="feedback-bar"
            >
              <span class="feedback-text">这条回复对你有帮助吗？</span>
              <button class="feedback-btn" @click.stop="sendFeedback(i, true)">有</button>
              <button class="feedback-btn" @click.stop="sendFeedback(i, false)">没有</button>
            </div>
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
        <div class="input-wrapper" :class="{ disabled: session?.status === 'CLOSED' }">
          <textarea
            ref="inputRef"
            v-model="inputText"
            placeholder="输入消息..."
            rows="1"
            :disabled="session?.status === 'CLOSED'"
            @keydown.enter.exact.prevent="handleSend"
            @input="autoResize"
          />
          <button
            class="send-btn"
            :disabled="!inputText.trim() || loading || session?.status === 'CLOSED'"
            @click="handleSend"
          >
            <el-icon><Promotion /></el-icon>
          </button>
        </div>
        <p class="tip" v-if="session?.status !== 'CLOSED'">AI 可能产生不准确内容，请谨慎参考</p>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import { chat, getChatSessionDetail, getChatSessionMessages, sendChatFeedback } from '@/api'
import { ElMessage } from 'element-plus'
import { Promotion, User } from '@element-plus/icons-vue'

const route = useRoute()
const sessionId = computed(() => route.params.sessionId)

const session = ref(null)
const messages = ref([])
const loading = ref(false)
const inputRef = ref(null)
const inputText = ref('')
const activeFeedbackIndex = ref(null)

onMounted(async () => {
  await Promise.all([loadSession(), loadMessages()])
})

async function loadSession() {
  try {
    const res = await getChatSessionDetail(sessionId.value)
    session.value = res?.data ?? res
  } catch {
    session.value = { title: '会话详情', status: 'ACTIVE' }
  }
}

async function loadMessages() {
  try {
    const res = await getChatSessionMessages(sessionId.value)
    const list = res?.data?.record ?? res?.data?.list ?? res?.data ?? res ?? []
    messages.value = Array.isArray(list)
        ? list.map((m) => ({
          role: m.senderType === 'USER' ? 'user' : 'assistant',
          content: m.content || m.message || '',
          senderType: m.senderType,
          messageIndex: m.messageIndex,
          createdAt: m.createdAt,
          responseTimeMs: m.responseTimeMs,
          feedback: m.feedback,
          isTemp: false
        }))
        : []
  } catch {
    messages.value = []
  }
}

async function sendMessage(text) {
  if (!text?.trim() || loading.value) return
  if (session.value?.status === 'CLOSED') {
    ElMessage.warning('该对话已关闭，无法发送消息')
    return
  }
  const question = text.trim()
  inputText.value = ''
  messages.value.push({
    role: 'user',
    content: question,
    createdAt: new Date().toISOString(),
    isTemp: true
  })
  loading.value = true
  try {
    const res = await chat({
      userId: JSON.parse(localStorage.getItem("userInfo"))?.id || undefined,
      content: question,
      sessionId: sessionId.value,
      history: messages.value.slice(-10).map((m) => ({ role: m.role, content: m.content })),
      allowPersonalizedContent: false
    })
    if (res.code !== 200) {
      messages.value.push({
        role: 'assistant',
        content: '抱歉，服务暂时不可用，请稍后重试。错误信息：' + (res.message || '未知错误'),
        createdAt: new Date().toISOString(),
        isTemp: true
      })
      return
    }
    const answer = res?.data?.chatResponse?.message?.content ?? res?.data?.answer ?? '（接口未联通，请配置后端 API）'
    messages.value.push({
      role: 'assistant',
      content: answer,
      createdAt: new Date().toISOString(),
      isTemp: true
    })
  } catch (e) {
    messages.value.push({
      role: 'assistant',
      content: '抱歉，服务暂时不可用，请稍后重试。错误信息：' + (e.message || '未知错误'),
      createdAt: new Date().toISOString(),
      isTemp: true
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
  return text.replace(/\n/g, '<br>').replace(/`([^`]+)`/g, '<code>$1</code>')
}

function formatTime(t) {
  if (!t) return '-'
  return new Date(t).toLocaleString('zh-CN')
}

async function handleFeedbackClick(index) {
  const msg = messages.value[index]
  if (!msg || msg.role !== 'assistant') return
  activeFeedbackIndex.value = index
}

async function sendFeedback(index, helpful) {
  const msg = messages.value[index]
  if (!msg) return
  try {
    await sendChatFeedback(sessionId.value, msg.messageIndex, helpful)
    ElMessage.success('已提交反馈')
    msg.feedback = helpful ? 'HELPFUL' : 'NOT_HELPFUL'
  } catch (e) {
    ElMessage.error(e.response?.data?.message || e.message || '反馈失败（接口未联通）')
  } finally {
    activeFeedbackIndex.value = null
  }
}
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

.detail-header {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 16px;
  margin-bottom: 16px;
}

.title-wrap {
  display: flex;
  gap: 12px;
  align-items: center;
}

.detail-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text);
}

.meta {
  margin-top: 8px;
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  color: var(--color-text-secondary);
  font-size: 12px;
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
  background: rgba(0, 0, 0, 0.1);
  padding: 2px 6px;
  border-radius: 4px;
}

.msg-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: var(--color-text-secondary);
  margin-bottom: 6px;
}

.msg-index {
  font-weight: 500;
}

.msg-rt {
  opacity: 0.9;
}

.feedback-bar {
  margin-top: 6px;
  font-size: 12px;
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  gap: 8px;
}

.feedback-btn {
  border: none;
  background: transparent;
  color: var(--color-primary);
  cursor: pointer;
  padding: 0 4px;
}

.feedback-btn:hover {
  text-decoration: underline;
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

.input-wrapper.disabled {
  opacity: 0.7;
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

.typing span:nth-child(2) {
  animation-delay: 0.2s;
}
.typing span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes bounce {
  0%,
  80%,
  100% {
    transform: translateY(0);
  }
  40% {
    transform: translateY(-6px);
  }
}
</style>
