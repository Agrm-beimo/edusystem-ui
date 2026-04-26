<template>
  <div class="profile-page">
    <AppHeader />
    <div class="profile-container">
      <div class="profile-card">
        <h1 class="title">个人中心</h1>
        <el-tabs v-model="activeTab">
          <el-tab-pane label="个人信息" name="info">
            <div class="info-section">
              <el-descriptions :column="1" border>
                <el-descriptions-item label="用户名">
                  {{ userStore.userInfo?.username || '-' }}
                </el-descriptions-item>
                <el-descriptions-item label="邮箱">
                  {{ userStore.userInfo?.email || '-' }}
                </el-descriptions-item>
                <el-descriptions-item label="身份">
                  {{ roleText }}
                </el-descriptions-item>
              </el-descriptions>
              <div v-if="userStore.userInfo?.userType === 'STUDENT'" class="student-profile-section">
                <h3 class="section-title">学生档案</h3>
                <div v-if="!studentProfile" class="empty-profile">暂无学生档案</div>
                <el-descriptions v-else :column="1" border>
                  <el-descriptions-item label="真实姓名">
                    {{ studentProfile.realName || '-' }}
                  </el-descriptions-item>
                  <el-descriptions-item label="性别">
                    {{ genderText }}
                  </el-descriptions-item>
                  <el-descriptions-item label="出生日期">
                    {{ studentProfile.birthDate || '-' }}
                  </el-descriptions-item>
                  <el-descriptions-item label="当前年级">
                    {{ studentProfile.currentGrade || '-' }}
                  </el-descriptions-item>
                  <el-descriptions-item label="所在学校">
                    {{ studentProfile.schoolName || '-' }}
                  </el-descriptions-item>
                  <el-descriptions-item label="学术兴趣">
                    {{ formatArr(studentProfile.academicInterests) }}
                  </el-descriptions-item>
                  <el-descriptions-item label="目标专业">
                    {{ formatArr(studentProfile.targetMajors) }}
                  </el-descriptions-item>
                  <el-descriptions-item label="目标院校">
                    {{ formatArr(studentProfile.targetUniversities) }}
                  </el-descriptions-item>
                  <el-descriptions-item label="学业成绩">
                    {{ formatScores(studentProfile.academicScores) }}
                  </el-descriptions-item>
                </el-descriptions>
              </div>
              <div class="btn-group">
                <el-button type="primary" @click="openUserEditDialog">
                  修改个人信息
                </el-button>
                <el-button
                  v-if="userStore.userInfo?.userType === 'STUDENT'"
                  type="primary"
                  plain
                  @click="openProfileEditDialog"
                >
                  修改学生档案
                </el-button>
              </div>
            </div>
          </el-tab-pane>
          <el-tab-pane label="咨询记录" name="history">
            <div class="history-section">
              <div v-if="sessions.length === 0" class="empty">
                暂无咨询记录，前往
                <router-link to="/">首页</router-link>
                开始咨询
              </div>
              <template v-else>
                <el-table :data="sessions" v-loading="sessionLoading" border stripe>
                  <el-table-column prop="title" label="标题" min-width="240" show-overflow-tooltip />
                  <el-table-column prop="messageCount" label="会话数量" width="100" />
                  <el-table-column prop="status" label="状态" width="110">
                    <template #default="{ row }">
                      <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" size="small">
                        {{ row.status }}
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="createdAt" label="创建时间" width="180">
                    <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
                  </el-table-column>
                  <el-table-column label="操作" width="260" fixed="right">
                    <template #default="{ row }">
                      <el-button link type="primary" size="small" @click="goDetail(row)">
                        查看详情
                      </el-button>
                      <el-button link type="warning" size="small" @click="handleSummary(row)">
                        会话总结
                      </el-button>
                      <el-button link type="danger" size="small" @click="removeSession(row)">
                        删除对话
                      </el-button>
                    </template>
                  </el-table-column>
                </el-table>
                <el-pagination
                  v-model:current-page="sessionPage"
                  v-model:page-size="sessionSize"
                  :total="sessionTotal"
                  layout="total, prev, pager, next"
                  class="pagination"
                  @current-change="loadSessions"
                />
              </template>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>

    <el-dialog
      v-model="showUserEditDialog"
      title="修改个人信息"
      width="400"
      destroy-on-close
      @opened="initUserEditForm"
    >
      <el-form ref="userEditFormRef" :model="userEditForm" :rules="userEditRules" label-width="80">
        <el-form-item label="用户名">
          <el-input v-model="userEditForm.username" disabled />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="userEditForm.email" placeholder="请输入邮箱" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showUserEditDialog = false">取消</el-button>
        <el-button type="primary" :loading="userSaveLoading" @click="saveUserInfo">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="showProfileEditDialog"
      title="修改学生档案"
      width="560"
      destroy-on-close
      @opened="initProfileEditForm"
    >
      <el-form ref="profileEditFormRef" :model="profileEditForm" label-width="100">
        <el-form-item label="真实姓名" prop="realName">
          <el-input v-model="profileEditForm.realName" placeholder="请输入真实姓名" />
        </el-form-item>
        <el-form-item label="性别" prop="gender">
          <el-select v-model="profileEditForm.gender" placeholder="请选择" style="width: 100%">
            <el-option label="男" value="MALE" />
            <el-option label="女" value="FEMALE" />
            <el-option label="其他" value="OTHER" />
          </el-select>
        </el-form-item>
        <el-form-item label="出生日期" prop="birthDate">
          <el-date-picker
            v-model="profileEditForm.birthDate"
            type="date"
            placeholder="选择日期"
            value-format="YYYY-MM-DD"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="当前年级" prop="currentGrade">
          <el-select
            v-model="profileEditForm.currentGrade"
            placeholder="请选择年级"
            clearable
            style="width: 100%"
          >
            <el-option label="高一" value="高一" />
            <el-option label="高二" value="高二" />
            <el-option label="高三" value="高三" />
          </el-select>
        </el-form-item>
        <el-form-item label="所在学校" prop="schoolName">
          <el-input v-model="profileEditForm.schoolName" placeholder="请输入学校名称" />
        </el-form-item>
        <el-form-item label="学术兴趣" prop="academicInterests">
          <el-select
            v-model="profileEditForm.academicInterests"
            multiple
            filterable
            placeholder="可搜索选择"
            style="width: 100%"
          >
            <el-option
              v-for="item in academicInterestsOptions"
              :key="item"
              :label="item"
              :value="item"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="目标专业" prop="targetMajors">
          <el-select
            v-model="profileEditForm.targetMajors"
            multiple
            filterable
            placeholder="可搜索选择"
            style="width: 100%"
          >
            <el-option
              v-for="item in targetMajorsOptions"
              :key="item"
              :label="item"
              :value="item"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="目标院校" prop="targetUniversities">
          <el-select
            v-model="profileEditForm.targetUniversities"
            multiple
            filterable
            placeholder="可搜索选择"
            style="width: 100%"
          >
            <el-option
              v-for="item in targetUniversitiesOptions"
              :key="item"
              :label="item"
              :value="item"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="学业成绩" required>
          <div class="scores-form">
            <div
              v-for="subj in MAIN_SUBJECTS"
              :key="subj.key"
              class="score-row score-row-full"
            >
              <span class="required-label">{{ subj.label }}（必填）</span>
              <el-input-number
                v-model="profileEditForm.academicScores[subj.key]"
                :min="0"
                :max="subj.maxScore"
                :placeholder="`${subj.label}分数`"
                size="small"
                controls-position="right"
              />
            </div>
            <div
              v-for="(row, rowIndex) in OPTIONAL_SUBJECT_ROWS"
              :key="rowIndex"
              class="score-row-pair"
            >
              <div
                v-for="subj in row"
                :key="subj.key"
                class="score-item"
              >
                <el-checkbox
                  v-model="subjectList.find(s => s.key === subj.key).checked"
                  :label="subj.label"
                />
                <el-input-number
                  v-if="subjectList.find(s => s.key === subj.key).checked"
                  v-model="profileEditForm.academicScores[subj.key]"
                  :min="0"
                  :max="subj.maxScore"
                  :placeholder="`${subj.label}分数`"
                  size="small"
                  controls-position="right"
                />
              </div>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showProfileEditDialog = false">取消</el-button>
        <el-button type="primary" :loading="profileSaveLoading" @click="saveStudentProfile">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="summaryVisible" title="会话总结" width="520" destroy-on-close>
      <div class="summary-content">
        <div v-if="summaryLoading" class="summary-loading">加载中...</div>
        <div v-else class="summary-text">
          {{ summaryText || '暂无总结' }}
        </div>
      </div>
      <template #footer>
        <el-button @click="summaryVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, reactive } from 'vue'
import AppHeader from '@/components/AppHeader.vue'
import { useUserStore } from '@/stores/user'
import {
  getChatHistory,
  getChatSessionDetail,
  deleteChatSession,
  summarizeChatSession,
  updateUserInfo,
  getStudentProfile,
  updateStudentProfile
} from '@/api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'

const userStore = useUserStore()
const router = useRouter()
const activeTab = ref('info')
const showUserEditDialog = ref(false)
const showProfileEditDialog = ref(false)
const userSaveLoading = ref(false)
const profileSaveLoading = ref(false)
const studentProfile = ref(null)

const sessions = ref([])
const sessionLoading = ref(false)
const sessionPage = ref(1)
const sessionSize = ref(20)
const sessionTotal = ref(0)

const summaryVisible = ref(false)
const summaryLoading = ref(false)
const summaryText = ref('')

const userEditFormRef = ref(null)
const userEditForm = reactive({
  username: '',
  email: ''
})

const userEditRules = {
  email: [{ required: true, message: '请输入邮箱', trigger: 'blur' }]
}

const profileEditFormRef = ref(null)
const profileEditForm = reactive({
  realName: '',
  gender: '',
  birthDate: '',
  currentGrade: '',
  schoolName: '',
  academicInterests: [],
  targetMajors: [],
  targetUniversities: [],
  academicScores: {}
})

const academicInterestsOptions = [
  '计算机科学',
  '数学',
  '物理',
  '化学',
  '生物',
  '历史',
  '地理',
  '政治',
  '文学',
  '经济学'
]

const targetMajorsOptions = [
  '计算机科学与技术',
  '软件工程',
  '人工智能',
  '电子信息工程',
  '数学与应用数学',
  '物理学',
  '化学',
  '生物科学',
  '金融学',
  '法学'
]

const targetUniversitiesOptions = [
  '清华大学',
  '北京大学',
  '山东科技大学',
  '复旦大学',
  '上海交通大学',
  '浙江大学',
  '南京大学',
  '中国科学技术大学',
  '西安交通大学',
  '哈尔滨工业大学'
]

const MAIN_SUBJECTS = [
  { key: '语文', label: '语文', required: true, maxScore: 150 },
  { key: '数学', label: '数学', required: true, maxScore: 150 },
  { key: '英语', label: '英语', required: true, maxScore: 150 }
]

const OPTIONAL_SUBJECT_ROWS = [
  [
    { key: '物理', label: '物理', maxScore: 100 },
    { key: '化学', label: '化学', maxScore: 100 }
  ],
  [
    { key: '生物', label: '生物', maxScore: 100 },
    { key: '历史', label: '历史', maxScore: 100 }
  ],
  [
    { key: '地理', label: '地理', maxScore: 100 },
    { key: '政治', label: '政治', maxScore: 100 }
  ]
]

const SUBJECT_KEYS = [...MAIN_SUBJECTS, ...OPTIONAL_SUBJECT_ROWS.flat()]

const subjectList = reactive(
  SUBJECT_KEYS.map((s) => ({
    ...s,
    checked: s.required ?? false
  }))
)

const roleText = computed(() => {
  const m = { STUDENT: '学生', PARENT: '家长', ADMIN: '管理员' }
  return m[userStore.userInfo?.userType] || '-'
})

const genderText = computed(() => {
  const m = { MALE: '男', FEMALE: '女', OTHER: '其他' }
  return studentProfile.value ? m[studentProfile.value.gender] || '-' : '-'
})

function formatArr(arr) {
  if (!arr || !Array.isArray(arr)) return '-'
  return arr.length ? arr.join('、') : '-'
}

function formatScores(scores) {
  if (!scores || typeof scores !== 'object') return '-'
  const arr = Object.entries(scores).map(([k, v]) => `${k}: ${v}`)
  return arr.length ? arr.join('；') : '-'
}

function parseJsonArray(val) {
  if (Array.isArray(val)) return val
  if (typeof val === 'string') {
    try {
      return JSON.parse(val)
    } catch {
      return []
    }
  }
  return []
}

function parseJsonObject(val) {
  if (val && typeof val === 'object' && !Array.isArray(val)) return val
  if (typeof val === 'string') {
    try {
      return JSON.parse(val)
    } catch {
      return {}
    }
  }
  return {}
}

function normalizeProfile(p) {
  if (!p) return null
  return {
    id: p.id,
    realName: p.realName ?? p.real_name,
    gender: p.gender,
    birthDate: p.birthDate ?? p.birth_date,
    currentGrade: p.currentGrade ?? p.current_grade,
    schoolName: p.schoolName ?? p.school_name,
    academicInterests:
      p.academicInterestsAsList ??
      parseJsonArray(p.academicInterests ?? p.academic_interests),
    targetMajors:
      p.targetMajorsAsList ?? parseJsonArray(p.targetMajors ?? p.target_majors),
    targetUniversities:
      p.targetUniversitiesAsList ??
      parseJsonArray(p.targetUniversities ?? p.target_universities),
    academicScores:
      p.academicScoresAsMap ??
      parseJsonObject(p.academicScores ?? p.academic_scores)
  }
}

async function fetchStudentProfile() {
  if (userStore.userInfo?.userType !== 'STUDENT') return
  try {
    const res = await getStudentProfile({ userId: userStore.userInfo?.id })
    const raw = res?.data ?? res
    studentProfile.value = raw && (raw.id || raw.realName || raw.real_name)
      ? normalizeProfile(raw)
      : null
  } catch {
    studentProfile.value = null
  }
}

onMounted(async () => {
  try {
    await Promise.all([loadSessions(), fetchStudentProfile()])
  } catch {
    sessions.value = []
  }
})

function formatTime(t) {
  if (!t) return '-'
  const d = new Date(t)
  return d.toLocaleString('zh-CN')
}

function pickSessionId(row) {
  return row?.sessionId ?? row?.id
}

async function loadSessions() {
  sessionLoading.value = true
  try {
    const res = await getChatHistory({
      pageNum: sessionPage.value,
      pageSize: sessionSize.value
    })
    const data = res?.data ?? res
    sessions.value = data?.record ?? data?.records ?? []
    sessionTotal.value = data?.total ?? sessions.value.length
  } catch {
    sessions.value = []
    sessionTotal.value = 0
  } finally {
    sessionLoading.value = false
  }
}

function goDetail(row) {
  const sid = pickSessionId(row)
  if (!sid) return
  router.push({ name: 'SessionDetail', params: { sessionId: sid } })
}

async function handleSummary(row) {
  const sid = pickSessionId(row)
  if (!sid) return
  if (row.status === 'ACTIVE') {
    try {
      await ElMessageBox.confirm(
        '是否总结对话（总结对话会使当前对话变为关闭状态，处于关闭状态的对话仅能查看，无法继续对话）？',
        '提示',
        { type: 'warning', confirmButtonText: '是', cancelButtonText: '否' }
      )
    } catch {
      return
    }
    summaryText.value = ''
    summaryVisible.value = true
    summaryLoading.value = true
    try {
      const res = await summarizeChatSession(sid)
      const data = res?.data ?? res
      summaryText.value = data?.sessionSummary ?? data?.summary ?? ''
      row.status = 'CLOSED'
      row.sessionSummary = summaryText.value
    } catch (e) {
      summaryVisible.value = false
      ElMessage.error(e.response?.data?.message || e.message || '总结失败（接口未创建/未联通）')
    } finally {
      summaryLoading.value = false
    }
  } else {
    summaryText.value = row.sessionSummary || ''
    summaryVisible.value = true
    if (!summaryText.value) {
      summaryLoading.value = true
      try {
        const res = await getChatSessionDetail(sid)
        const data = res?.data ?? res
        summaryText.value = data?.sessionSummary ?? data?.summary ?? ''
      } catch {
        summaryText.value = ''
      } finally {
        summaryLoading.value = false
      }
    }
  }
}

async function removeSession(row) {
  const sid = pickSessionId(row)
  if (!sid) return
  try {
    await ElMessageBox.confirm('确定删除该对话？此操作不可恢复。', '提示', { type: 'warning' })
  } catch {
    return
  }
  try {
    await deleteChatSession(sid)
    ElMessage.success('删除成功')
    await loadSessions()
  } catch (e) {
    ElMessage.error(e.response?.data?.message || e.message || '删除失败')
  }
}

function openUserEditDialog() {
  showUserEditDialog.value = true
}

function openProfileEditDialog() {
  showProfileEditDialog.value = true
}

function initUserEditForm() {
  userEditForm.username = userStore.userInfo?.username || ''
  userEditForm.email = userStore.userInfo?.email || ''
}

function initProfileEditForm() {
  const p = studentProfile.value
  if (p) {
    profileEditForm.realName = p.realName ?? ''
    profileEditForm.gender = p.gender ?? ''
    profileEditForm.birthDate = p.birthDate ?? ''
    profileEditForm.currentGrade = p.currentGrade ?? ''
    profileEditForm.schoolName = p.schoolName ?? ''
    profileEditForm.academicInterests = Array.isArray(p.academicInterests)
      ? [...p.academicInterests]
      : []
    profileEditForm.targetMajors = Array.isArray(p.targetMajors)
      ? [...p.targetMajors]
      : []
    profileEditForm.targetUniversities = Array.isArray(p.targetUniversities)
      ? [...p.targetUniversities]
      : []
    profileEditForm.academicScores = p.academicScores && typeof p.academicScores === 'object'
      ? { ...p.academicScores }
      : {}
    SUBJECT_KEYS.forEach((s, i) => {
      subjectList[i].checked = s.required || !!profileEditForm.academicScores[s.key]
    })
  } else {
    profileEditForm.realName = ''
    profileEditForm.gender = ''
    profileEditForm.birthDate = ''
    profileEditForm.currentGrade = ''
    profileEditForm.schoolName = ''
    profileEditForm.academicInterests = []
    profileEditForm.targetMajors = []
    profileEditForm.targetUniversities = []
    profileEditForm.academicScores = {}
    SUBJECT_KEYS.forEach((s, i) => {
      subjectList[i].checked = s.required
    })
  }
}

async function saveUserInfo() {
  await userEditFormRef.value?.validate().catch(() => {})
  userSaveLoading.value = true
  try {
    await updateUserInfo({
      username: userEditForm.username,
      email: userEditForm.email
    })
    // 通过 fetchUserInfo 重新获取用户信息以更新 store
    await userStore.fetchUserInfo()
    ElMessage.success('保存成功')
    showUserEditDialog.value = false
  } catch (e) {
    ElMessage.error(e.response?.data?.message || e.message || '保存失败')
  } finally {
    userSaveLoading.value = false
  }
}

async function saveStudentProfile() {
  const requiredSubjects = MAIN_SUBJECTS
  const missingRequired = requiredSubjects.some(
    (s) =>
      profileEditForm.academicScores[s.key] == null ||
      profileEditForm.academicScores[s.key] === ''
  )
  if (missingRequired) {
    ElMessage.warning('请填写语、数、英三门必填成绩')
    return
  }
  profileSaveLoading.value = true
  try {
    const scores = {}
    SUBJECT_KEYS.forEach((s) => {
      const row = subjectList.find((x) => x.key === s.key)
      if (s.required || row?.checked) {
        const v = profileEditForm.academicScores[s.key]
        if (v != null && v !== '') scores[s.key] = Number(v)
      }
    })
    const res = await updateStudentProfile({
      userId: userStore.userInfo?.id,
      realName: profileEditForm.realName || null,
      gender: profileEditForm.gender || null,
      birthDate: profileEditForm.birthDate || null,
      currentGrade: profileEditForm.currentGrade || null,
      schoolName: profileEditForm.schoolName || null,
      academicInterests: profileEditForm.academicInterests,
      targetMajors: profileEditForm.targetMajors,
      targetUniversities: profileEditForm.targetUniversities,
      academicScores: Object.keys(scores).length ? scores : null
    })
    if (res.code !== 200) {
      ElMessage.error(res.message)
      return
    }
    await fetchStudentProfile()
    ElMessage.success('保存成功')
    showProfileEditDialog.value = false
  } catch (e) {
    ElMessage.error(e.response?.data?.message || e.message || '保存失败')
  } finally {
    profileSaveLoading.value = false
  }
}
</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.profile-container {
  flex: 1;
  max-width: 1000px;
  margin: 0 auto;
  padding: 24px;
  width: 100%;
}

.profile-card {
  background: var(--color-bg-elevated);
  border-radius: var(--radius);
  border: 1px solid var(--color-border);
  padding: 24px;
}

.title {
  font-size: 22px;
  font-weight: 600;
  margin-bottom: 24px;
  color: var(--color-text);
}

.info-section,
.history-section {
  padding: 16px 0;
}

.btn-group {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}

.empty {
  color: var(--color-text-secondary);
  text-align: center;
  padding: 40px;
}

.empty a {
  color: var(--color-primary);
}

.pagination {
  margin-top: 16px;
  justify-content: flex-end;
}

.student-profile-section {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid var(--color-border);
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 16px;
  color: var(--color-text);
}

.empty-profile {
  color: var(--color-text-secondary);
  padding: 24px;
  text-align: center;
  background: var(--color-bg);
  border-radius: var(--radius-sm);
}

.scores-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.score-row-full {
  display: flex;
  align-items: center;
  gap: 8px;
}

.score-row-full .required-label {
  min-width: 90px;
  font-size: 14px;
}

.score-row-pair {
  display: flex;
  gap: 48px;
}

.score-item {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 180px;
}

.score-item :deep(.el-checkbox) {
  margin-right: 0;
}

.score-row-full :deep(.el-input-number),
.score-item :deep(.el-input-number) {
  width: 120px;
}

.summary-content {
  padding: 12px 0;
}

.summary-loading {
  color: var(--color-text-secondary);
  padding: 16px 0;
}

.summary-text {
  white-space: pre-wrap;
  line-height: 1.8;
  color: var(--color-text);
}
</style>
