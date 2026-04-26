<template>
  <div class="admin-page">
    <h2 class="page-title">系统权限管理</h2>
    <p class="page-desc">管理角色与权限分配</p>
    <el-table :data="roleList" v-loading="loading" border stripe>
      <el-table-column prop="roleId" label="角色ID" width="90" align="center" />
      <el-table-column prop="roleName" label="角色名称" width="140">
        <template #default="{ row }">
          <el-tag :type="roleTagMap[row.roleCode] || 'info'">{{ row.roleName }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="roleCode" label="角色编码" width="120" />
      <el-table-column prop="permissions" label="权限列表">
        <template #default="{ row }">
          <el-tag
            v-for="p in (row.permissions || [])"
            :key="p.permissionId"
            size="small"
            class="perm-tag"
          >
            {{ p.permissionName }}
          </el-tag>
          <span v-if="!row.permissions?.length" class="text-muted">无</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="120" align="center">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="editPermission(row)">
            编辑
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" title="编辑权限" width="520">
      <el-form label-position="top">
        <el-form-item label="角色">
          <el-input :model-value="currentRole?.roleName" disabled />
        </el-form-item>
        <el-form-item label="权限">
          <el-checkbox-group v-model="selectedPermIds">
            <div class="perm-checkbox-list">
              <el-checkbox
                v-for="p in allPermList"
                :key="p.permissionId"
                :label="p.permissionId"
              >
                {{ p.permissionName }} ({{ p.permissionCode }})
              </el-checkbox>
            </div>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="savePermission">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getPermissionList, assignRolePermission } from '@/api'
import { ElMessage } from 'element-plus'

const roleList = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const currentRole = ref(null)
const selectedPermIds = ref([])

/** 从后端 rolePermissions 的 key 中解析角色信息 */
function parseRoleKey(key) {
  const roleIdMatch = key.match(/roleId=(\d+)/)
  const roleNameMatch = key.match(/roleName=([^,)]+)/)
  const roleCodeMatch = key.match(/roleCode=([^,)]+)/)
  return {
    roleId: roleIdMatch ? +roleIdMatch[1] : null,
    roleName: roleNameMatch ? roleNameMatch[1].trim() : key,
    roleCode: roleCodeMatch ? roleCodeMatch[1].trim() : ''
  }
}

/** 从所有角色权限中收集去重后的全部权限项 */
const allPermList = computed(() => {
  const map = new Map()
  roleList.value.forEach((r) => {
    (r.permissions || []).forEach((p) => {
      if (!map.has(p.permissionId)) {
        map.set(p.permissionId, {
          permissionId: p.permissionId,
          permissionName: p.permissionName,
          permissionCode: p.permissionCode
        })
      }
    })
  })
  return Array.from(map.values()).sort((a, b) => a.permissionId - b.permissionId)
})

const roleTagMap = {
  ADMIN: 'danger',
  USER: 'info',
  STUDENT: 'primary',
  PARENT: 'success'
}

onMounted(loadPermissions)

async function loadPermissions() {
  loading.value = true
  try {
    const res = await getPermissionList()
    const data = res?.data ?? res
    const rolePermissions = data?.rolePermissions ?? {}
    roleList.value = Object.entries(rolePermissions).map(([key, perms]) => ({
      ...parseRoleKey(key),
      permissions: perms || []
    }))
    roleList.value.sort((a, b) => (a.roleId ?? 0) - (b.roleId ?? 0))
  } catch (e) {
    roleList.value = []
    ElMessage.error(e.message || '加载权限列表失败')
  } finally {
    loading.value = false
  }
}

function editPermission(row) {
  currentRole.value = row
  selectedPermIds.value = (row.permissions || []).map((p) => p.permissionId)
  dialogVisible.value = true
}

async function savePermission() {
  if (!currentRole.value) return
  try {
    await assignRolePermission({
      roleId: currentRole.value.roleId,
      roleCode: currentRole.value.roleCode,
      permissionIds: selectedPermIds.value
    })
    ElMessage.success('保存成功')
    dialogVisible.value = false
    loadPermissions()
  } catch (e) {
    ElMessage.error(e.response?.data?.message || e.message || '保存失败')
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
  margin-bottom: 8px;
  color: var(--color-text);
}

.page-desc {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin-bottom: 20px;
}

.perm-tag {
  margin-right: 6px;
  margin-bottom: 4px;
}

.perm-checkbox-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 320px;
  overflow-y: auto;
}

.text-muted {
  color: var(--color-text-secondary);
  font-size: 13px;
}
</style>
