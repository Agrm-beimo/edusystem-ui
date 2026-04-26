<template>
  <div class="admin-page">
    <h2 class="page-title">模型配置</h2>
    <p class="page-desc">配置大模型 API 参数，用于智能咨询生成回答</p>
    <div class="toolbar">
      <el-button type="primary" @click="openAddDialog">
        <el-icon><Plus /></el-icon>
        添加配置
      </el-button>
    </div>
    <el-table :data="configs" v-loading="loading" border stripe>
      <el-table-column type="index" label="序号" width="70" align="center" :index="(i) => i + 1" />
      <el-table-column prop="modelName" label="模型名称" min-width="140" />
      <el-table-column prop="modelProvider" label="提供商" width="110" />
      <el-table-column prop="apiEndpoint" label="api接口" min-width="220" show-overflow-tooltip />
      <el-table-column prop="apiKey" label="apiKey" width="100">
        <template #default="{ row }">{{ row.apiKey || '-' }}</template>
      </el-table-column>
      <el-table-column prop="stream" label="stream" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="row.stream === 1 ? 'success' : 'info'" size="small">
            {{ row.stream === 1 ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="modelParameters" label="模型参数" min-width="180" show-overflow-tooltip>
        <template #default="{ row }">
          <span class="params-text">{{ formatParams(row.modelParameters) }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="isDefault" label="默认模型" width="120" align="center">
        <template #default="{ row }">
          <el-tag :type="row.isDefault === 1 ? 'primary' : 'info'" size="small">
            {{ row.isDefault === 1 ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="updatedAt" label="更新时间" width="170">
        <template #default="{ row }">{{ formatTime(row.updatedAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="100" fixed="right" align="center">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="openEditDialog(row)">
            修改配置
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-model="editVisible"
      :title="isAdd ? '添加模型配置' : '修改配置'"
      width="560"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" label-width="120" v-if="!isAdd">
        <el-form-item label="stream">
          <el-radio-group v-model="form.stream">
            <el-radio :value="1">是</el-radio>
            <el-radio :value="0">否</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="top_p">
          <el-input-number v-model="form.top_p" :min="0" :max="1" :step="0.1" :precision="2" style="width: 160px" />
          &nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp核采样率
        </el-form-item>
        <el-form-item label="num_predict">
          <el-input-number v-model="form.num_predict" :min="1" :max="10000" style="width: 160px" />
          &nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp生成最大长度
        </el-form-item>
        <el-form-item label="temperature">
          <el-input-number v-model="form.temperature" :min="0" :max="2" :step="0.1" :precision="2" style="width: 160px" />
          &nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp模型温度
        </el-form-item>
        <el-form-item label="repeat_penalty">
          <el-input-number v-model="form.repeat_penalty" :min="0" :max="5" :step="0.1" :precision="2" style="width: 160px" />
          &nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp重复惩罚
        </el-form-item>
        <el-form-item label="frequency_penalty">
          <el-input-number v-model="form.frequency_penalty" :min="0" :max="2" :step="0.1" :precision="2" style="width: 160px" />
          &nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp频率惩罚
        </el-form-item>
        <el-form-item label="设置为默认配置">
          <el-radio-group v-model="form.isDefault">
            <el-radio :value="1">是</el-radio>
            <el-radio :value="0">否</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <el-form ref="addFormRef" :model="addForm" :rules="addRules" label-width="140" v-else>
        <el-form-item label="模型名称" prop="modelName">
          <el-select
            v-model="addForm.modelName"
            placeholder="请选择或输入模型名称"
            filterable
            allow-create
            style="width: 100%"
          >
            <el-option
              v-for="m in availableModelNames"
              :key="m"
              :label="m"
              :value="m"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="模型提供商" prop="modelProvider">
          <el-input v-model="addForm.modelProvider" placeholder="如 Ollama" />
        </el-form-item>
        <el-form-item label="api端点" prop="apiEndpoint">
          <el-input v-model="addForm.apiEndpoint" placeholder="如 http://localhost:11434/api/chat" />
        </el-form-item>
        <el-form-item label="apiKey">
          <el-input v-model="addForm.apiKey" placeholder="可选" />
        </el-form-item>
        <el-form-item label="stream 流式输出">
          <el-radio-group v-model="addForm.stream">
            <el-radio :value="1">是</el-radio>
            <el-radio :value="0">否</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="top_p">
          <el-input-number v-model="addForm.top_p" :min="0" :max="1" :step="0.1" :precision="2" style="width: 180px" />
          &nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp核采样率
        </el-form-item>
        <el-form-item label="num_predict">
          <el-input-number v-model="addForm.num_predict" :min="1" :max="10000" style="width: 180px" />
          &nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp生成最大长度
        </el-form-item>
        <el-form-item label="temperature">
          <el-input-number v-model="addForm.temperature" :min="0" :max="2" :step="0.1" :precision="2" style="width: 180px" />
          &nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp模型温度
        </el-form-item>
        <el-form-item label="repeat_penalty">
          <el-input-number v-model="addForm.repeat_penalty" :min="0" :max="5" :step="0.1" :precision="2" style="width: 180px" />
          &nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp重复惩罚
        </el-form-item>
        <el-form-item label="frequency_penalty">
          <el-input-number v-model="addForm.frequency_penalty" :min="0" :max="2" :step="0.1" :precision="2" style="width: 180px" />
          &nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp&nbsp频率惩罚
        </el-form-item>
        <el-form-item label="isDefault 默认配置">
          <el-radio-group v-model="addForm.isDefault">
            <el-radio :value="1">是</el-radio>
            <el-radio :value="0">否</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saveLoading" @click="saveConfig">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getModelConfigList, getAvailableModelList, createModelConfig, updateModelConfig } from '@/api'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'

const configs = ref([])
const loading = ref(false)
const editVisible = ref(false)
const saveLoading = ref(false)
const isAdd = ref(false)
const currentId = ref(null)
const availableModelNames = ref([])

const form = reactive({
  stream: 0,
  top_p: 0.9,
  num_predict: 1000,
  temperature: 0.5,
  repeat_penalty: 1.2,
  frequency_penalty: 0.2,
  isDefault: 0
})

const addForm = reactive({
  modelName: '',
  modelProvider: '',
  apiEndpoint: '',
  apiKey: '',
  stream: 1,
  top_p: 0.8,
  num_predict: 1200,
  temperature: 0.6,
  repeat_penalty: 1.2,
  frequency_penalty: 0.2,
  isDefault: 0
})

const addFormRef = ref(null)
const addRules = {
  modelName: [{ required: true, message: '请输入 modelName', trigger: 'blur' }],
  modelProvider: [{ required: true, message: '请输入 modelProvider', trigger: 'blur' }],
  apiEndpoint: [{ required: true, message: '请输入 apiEndpoint', trigger: 'blur' }]
}

function parseParams(str) {
  if (!str) return {}
  try {
    return typeof str === 'string' ? JSON.parse(str) : str
  } catch {
    return {}
  }
}

function formatParams(str) {
  const p = parseParams(str)
  return Object.keys(p).length ? JSON.stringify(p) : '-'
}

function formatTime(t) {
  if (!t) return '-'
  return new Date(t).toLocaleString('zh-CN')
}

onMounted(loadConfigs)

async function loadConfigs() {
  loading.value = true
  try {
    const res = await getModelConfigList()
    const data = res?.data ?? res
    configs.value = Array.isArray(data) ? data : []
  } catch (e) {
    configs.value = []
    ElMessage.error(e.message || '加载配置失败')
  } finally {
    loading.value = false
  }
}

function openEditDialog(row) {
  isAdd.value = false
  currentId.value = row.id
  const p = parseParams(row.modelParameters)
  form.stream = row.stream ?? 0
  form.top_p = p.top_p ?? 0.9
  form.num_predict = p.num_predict ?? 1000
  form.temperature = p.temperature ?? 0.5
  form.repeat_penalty = p.repeat_penalty ?? 1.2
  form.frequency_penalty = p.frequency_penalty ?? 0.2
  form.isDefault = row.isDefault ?? 0
  editVisible.value = true
}

async function openAddDialog() {
  isAdd.value = true
  currentId.value = null
  availableModelNames.value = []
  try {
    const res = await getAvailableModelList()
    const data = res?.data ?? res
    const models = data?.models ?? []
    availableModelNames.value = models.map((m) => m.name || m.model).filter(Boolean)
  } catch {
    availableModelNames.value = []
  }
  Object.assign(addForm, {
    modelName: '',
    modelProvider: '',
    apiEndpoint: '',
    apiKey: '',
    stream: 1,
    top_p: 0.8,
    num_predict: 1200,
    temperature: 0.6,
    repeat_penalty: 1.2,
    frequency_penalty: 0.2,
    isDefault: 0
  })
  editVisible.value = true
}

function buildModelParameters(obj) {
  return JSON.stringify({
    top_p: obj.top_p ?? 0.9,
    num_predict: obj.num_predict ?? 1000,
    temperature: obj.temperature ?? 0.5,
    repeat_penalty: obj.repeat_penalty ?? 1.2,
    frequency_penalty: obj.frequency_penalty ?? 0.2
  })
}

async function saveConfig() {
  if (isAdd.value) {
    try {
      await addFormRef.value?.validate()
    } catch {
      return
    }
  }
  saveLoading.value = true
  try {
    if (isAdd.value) {
      await createModelConfig({
        modelName: addForm.modelName,
        modelProvider: addForm.modelProvider,
        apiEndpoint: addForm.apiEndpoint,
        apiKey: addForm.apiKey || null,
        stream: addForm.stream,
        modelParameters: buildModelParameters(addForm),
        isDefault: addForm.isDefault
      })
      ElMessage.success('添加成功')
    } else {
      await updateModelConfig(currentId.value, {
        stream: form.stream,
        modelParameters: buildModelParameters(form),
        isDefault: form.isDefault
      })
      ElMessage.success('保存成功')
    }
    editVisible.value = false
    loadConfigs()
  } catch (e) {
    ElMessage.error(e.response?.data?.message || e.message || '保存失败')
  } finally {
    saveLoading.value = false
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
  margin-bottom: 16px;
}

.toolbar {
  margin-bottom: 16px;
}

.params-text {
  font-size: 12px;
  color: var(--color-text-secondary);
}
</style>
