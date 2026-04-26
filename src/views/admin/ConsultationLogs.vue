<template>
  <div class="admin-page">
    <h2 class="page-title">咨询日志</h2>
    <p class="page-desc">查看用户咨询记录，便于分析与优化</p>
    <div class="toolbar">
      <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
      />
      <el-input v-model="keyword" placeholder="搜索用户/问题" clearable style="width: 200px" />
      <el-button type="primary" @click="loadLogs">查询</el-button>
      <el-button @click="exportLogs">导出</el-button>
    </div>
    <el-table :data="logs" v-loading="loading" border>
      <el-table-column prop="sessionId" label="会话 ID" min-width="280" show-overflow-tooltip />
      <el-table-column prop="userId" label="用户 ID" width="100" />
      <el-table-column prop="username" label="用户名" width="120" />
      <el-table-column prop="title" label="对话标题" min-width="200" show-overflow-tooltip />
      <el-table-column prop="messageCount" label="消息数" width="80" align="center" />
      <el-table-column prop="sessionSummary" label="会话摘要" min-width="200" show-overflow-tooltip />
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'">{{ row.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="180">
        <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" size="small" @click="viewDetail(row)">查看详情</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next"
        class="pagination"
        @current-change="loadLogs"
    />

    <!-- 对话详情弹窗 -->
    <el-dialog
        v-model="dialogVisible"
        title="对话详情"
        width="900px"
        :close-on-click-modal="false"
    >
      <div class="conversation-detail">
        <div class="conversation-info">
          <div class="info-item">
            <span class="label">会话 ID:</span>
            <span class="value">{{ currentSession.sessionId }}</span>
          </div>
          <div class="info-item">
            <span class="label">标题:</span>
            <span class="value">{{ currentSession.title }}</span>
          </div>
          <div class="info-item">
            <span class="label">用户:</span>
            <span class="value">{{ currentSession.username }}</span>
          </div>
          <div class="info-item">
            <span class="label">状态:</span>
            <el-tag :type="currentSession.status === 'ACTIVE' ? 'success' : 'info'">
              {{ currentSession.status }}
            </el-tag>
          </div>
        </div>
        <el-divider />
        <div class="messages-container">
          <div
              v-for="msg in messages"
              :key="msg.messageIndex"
              class="message-item"
              :class="msg.senderType.toLowerCase()"
          >
            <div class="message-header">
              <el-tag :type="msg.senderType === 'USER' ? 'info' : 'success'" size="small">
                {{ msg.senderType === 'USER' ? '用户' : '系统' }}
              </el-tag>
              <span class="message-time">{{ formatTime(msg.createdAt) }}</span>
            </div>
            <div class="message-content">{{ msg.content }}</div>
          </div>
          <div v-if="messages.length === 0" class="empty-message">
            暂无对话记录
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="dialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getChatSessionPage, getChatSessionMessages, exportConsultationLogs } from '@/api'
import { ElMessage } from 'element-plus'

const logs = ref([])
const loading = ref(false)
const dateRange = ref(null)
const keyword = ref('')
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 弹窗相关
const dialogVisible = ref(false)
const currentSession = ref({})
const messages = ref([])
const messageLoading = ref(false)

onMounted(loadLogs)

async function loadLogs() {
  loading.value = true
  try {
    const res = await getChatSessionPage({
      pageNum: page.value,
      pageSize: pageSize.value,
      keyword: keyword.value || undefined,
      startDate: formatDate(dateRange.value?.[0]),
      endDate: formatDate(dateRange.value?.[1])
    })
    logs.value = res?.data?.record ?? res?.list ?? []
    total.value = res?.data?.total ?? res?.total ?? 0
  } catch (error) {
    console.error('加载日志失败:', error)
    ElMessage.error('加载咨询日志失败')
    logs.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

function formatTime(t) {
  if (!t) return '-'
  return new Date(t).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}


async function viewDetail(row) {
  currentSession.value = row
  dialogVisible.value = true
  await loadMessages(row.sessionId)
}

async function loadMessages(sessionId) {
  messageLoading.value = true
  try {
    const res = await getChatSessionMessages(sessionId)
    messages.value = res?.data ?? res ?? []
  } catch (error) {
    console.error('加载消息失败:', error)
    ElMessage.error('加载对话记录失败')
    messages.value = []
  } finally {
    messageLoading.value = false
  }
}

async function exportLogs() {
  try {
    const blob = await exportConsultationLogs({
      startDate: formatDate(dateRange.value?.[0]),
      endDate: formatDate(dateRange.value?.[1])
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'consultation-logs.csv'
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (e) {
    ElMessage.info('导出功能需对接后端')
  }
}



function formatDate(date) {
  if (!date) return undefined
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}


</script>

<style scoped>
.admin-page {
  background: var(--color-bg-elevated);
  border-radius: var(--radius);
  padding: 24px;
}

.page-title {
  font-size: 18px;
  margin-bottom: 8px;
  color: var(--color-text);
}

.page-desc {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin-bottom: 20px;
}

.toolbar {
  margin-bottom: 16px;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.pagination {
  margin-top: 16px;
  justify-content: flex-end;
}

.conversation-detail {
  max-height: 600px;
  overflow-y: auto;
}

.conversation-info {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.info-item .label {
  font-weight: 600;
  color: var(--color-text-secondary);
  min-width: 80px;
}

.info-item .value {
  color: var(--color-text);
}

.messages-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.message-item {
  padding: 16px;
  border-radius: 8px;
  background: #f5f7fa;
}

.message-item.user {
  background: #e3f2fd;
  margin-right: 40px;
}

.message-item.assistant {
  background: #f0f9eb;
  margin-left: 40px;
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.message-time {
  font-size: 12px;
  color: #909399;
}

.message-content {
  font-size: 14px;
  line-height: 1.6;
  color: var(--color-text);
  white-space: pre-wrap;
  word-break: break-word;
}

.empty-message {
  text-align: center;
  padding: 40px;
  color: #909399;
  font-size: 14px;
}
</style>
