<template>
  <div class="admin-page">
    <h2 class="page-title">用户管理</h2>
    <div class="toolbar">
      <el-input
        v-model="searchKeyword"
        placeholder="搜索用户名/邮箱"
        clearable
        style="width: 240px"
        @keyup.enter="loadUsers"
      />
      <el-button type="primary" @click="loadUsers">查询</el-button>
    </div>
    <el-table :data="users" v-loading="loading" border stripe>
      <el-table-column prop="id" label="ID" width="70" align="center" />
      <el-table-column label="头像" width="70" align="center">
        <template #default="{ row }">
          <el-avatar
            :size="36"
            :src="row.avatarUrl"
          >
            {{ (row.username || '').charAt(0).toUpperCase() }}
          </el-avatar>
        </template>
      </el-table-column>
      <el-table-column prop="username" label="用户名" min-width="100" />
      <el-table-column prop="email" label="邮箱" min-width="180" />
      <el-table-column prop="phone" label="电话" width="120">
        <template #default="{ row }">{{ row.phone || '-' }}</template>
      </el-table-column>
      <el-table-column prop="userType" label="用户类型" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="userTypeTagMap[row.userType] || 'info'" size="small">
            {{ userTypeMap[row.userType] || row.userType }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'danger'" size="small">
            {{ statusMap[row.status] || row.status }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="170">
        <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column prop="updatedAt" label="更新时间" width="170">
        <template #default="{ row }">{{ formatTime(row.updatedAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="180" fixed="right" align="center">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="editUser(row)">
            修改信息
          </el-button>
          <el-button
            link
            :type="row.status === 'ACTIVE' ? 'warning' : 'success'"
            size="small"
            @click="toggleLock(row)"
          >
            {{ row.status === 'ACTIVE' ? '锁定用户' : '解锁用户' }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination
      v-model:current-page="page"
      v-model:page-size="pageSize"
      :total="total"
      :page-sizes="[10, 20, 50]"
      layout="total, sizes, prev, pager, next, jumper"
      class="pagination"
      @size-change="loadUsers"
      @current-change="loadUsers"
    />

    <el-dialog v-model="editVisible" title="修改用户信息" width="420">
      <el-form :model="editForm" label-width="90">
        <el-form-item label="用户名">
          <el-input v-model="editForm.username" disabled />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="editForm.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="电话">
          <el-input v-model="editForm.phone" placeholder="请输入电话" />
        </el-form-item>
        <el-form-item label="用户类型">
          <el-select v-model="editForm.userType" style="width: 100%">
            <el-option label="管理员" value="ADMIN" />
            <el-option label="学生" value="STUDENT" />
            <el-option label="家长" value="PARENT" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" @click="saveUser">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getAdminUserList, updateAdminUser, lockAdminUser } from '@/api'
import { ElMessage, ElMessageBox } from 'element-plus'

const users = ref([])
const loading = ref(false)
const searchKeyword = ref('')
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const editVisible = ref(false)
const editForm = reactive({
  id: null,
  username: '',
  email: '',
  phone: '',
  userType: ''
})

const userTypeMap = {
  ADMIN: '管理员',
  STUDENT: '学生',
  PARENT: '家长'
}

const userTypeTagMap = {
  ADMIN: 'danger',
  STUDENT: 'primary',
  PARENT: 'success'
}

const statusMap = {
  ACTIVE: '正常',
  BANNED: '已锁定',
  INACTIVE: '已停用'
}

onMounted(() => loadUsers())

async function loadUsers() {
  loading.value = true
  try {
    const res = await getAdminUserList({
      pageNum: page.value,
      pageSize: pageSize.value,
      keyword: searchKeyword.value || undefined
    })
    const data = res?.data ?? res
    users.value = data?.record ?? data?.list ?? []
    total.value = data?.total ?? 0
  } catch (e) {
    users.value = []
    total.value = 0
    ElMessage.error(e.message || '加载用户列表失败')
  } finally {
    loading.value = false
  }
}

function formatTime(t) {
  if (!t) return '-'
  return new Date(t).toLocaleString('zh-CN')
}

function editUser(row) {
  editForm.id = row.id
  editForm.username = row.username
  editForm.email = row.email ?? ''
  editForm.phone = row.phone ?? ''
  editForm.userType = row.userType ?? ''
  editVisible.value = true
}

async function saveUser() {
  try {
    await updateAdminUser(editForm.id, {
      email: editForm.email,
      phone: editForm.phone,
      userType: editForm.userType
    })
    ElMessage.success('保存成功')
    editVisible.value = false
    loadUsers()
  } catch (e) {
    ElMessage.error(e.response?.data?.message || e.message || '保存失败')
  }
}

async function toggleLock(row) {
  const isActive = row.status === 'ACTIVE'
  const action = isActive ? '锁定' : '解锁'
  await ElMessageBox.confirm(`确定${action}用户 "${row.username}"？`, '提示', {
    type: 'warning'
  })
  try {
    await lockAdminUser(row.id, !isActive)
    ElMessage.success(`${action}成功`)
    loadUsers()
  } catch (e) {
    ElMessage.error(e.response?.data?.message || e.message || `${action}失败`)
  }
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
  margin-bottom: 20px;
  color: var(--color-text);
}

.toolbar {
  margin-bottom: 16px;
  display: flex;
  gap: 12px;
}

.pagination {
  margin-top: 16px;
  justify-content: flex-end;
}
</style>
