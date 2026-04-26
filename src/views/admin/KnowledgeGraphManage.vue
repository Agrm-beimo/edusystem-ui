<template>
  <div class="admin-page">
    <h2 class="page-title">知识图谱管理</h2>
    <p class="page-desc">维护教育知识本体：院校、专业、政策等</p>

    <!-- 标签页切换 -->
    <el-tabs v-model="activeTab" @tab-change="handleTabChange">
      <el-tab-pane label="院校管理" name="school" />
      <el-tab-pane label="专业管理" name="major" />
      <el-tab-pane label="政策管理" name="policy" />
    </el-tabs>

    <!-- 院校管理 -->
    <div v-if="activeTab === 'school'" class="tab-content">
      <div class="toolbar">
        <el-button type="primary" @click="showSchoolAddDialog">新增院校</el-button>
        <el-input
            v-model="schoolFilters.name"
            placeholder="请输入院校名称"
            clearable
            style="width: 200px;"
        />
        <el-select v-model="schoolFilters.province" placeholder="选择省份" clearable style="width: 140px;">
          <el-option label="北京" value="北京" />
          <el-option label="上海" value="上海" />
          <el-option label="山东" value="山东" />
          <el-option label="江苏" value="江苏" />
          <el-option label="浙江" value="浙江" />
        </el-select>
        <el-button type="primary" @click="loadSchoolList">查询</el-button>
      </div>

      <el-table :data="schoolList" v-loading="loading" border>
        <el-table-column type="index" label="序号" width="80" align="center" :index="(i) => i + 1" />
        <el-table-column prop="name" label="院校名称" width="150" />
        <el-table-column prop="schoolId" label="院校 ID" width="100" />
        <el-table-column prop="province" label="省份" width="100" />
        <el-table-column prop="city" label="城市" width="100" />
        <el-table-column prop="location" label="详细地址" width="200" />
        <el-table-column prop="founded_year" label="成立时间" width="90" />
        <el-table-column prop="admission_batch" label="批次" width="100" />
        <el-table-column prop="type" label="办学性质" width="100" />
        <el-table-column prop="category" label="类别" width="100" />
        <el-table-column prop="rank" label="院校层次" width="150" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="editSchool(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="deleteSchool(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrapper">
        <el-pagination
            v-model:current-page="schoolPagination.pageNum"
            v-model:page-size="schoolPagination.pageSize"
            :page-sizes="[10, 20, 50, 100]"
            :total="schoolPagination.total"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleSchoolSizeChange"
            @current-change="handleSchoolCurrentChange"
        />
      </div>
    </div>

    <!-- 专业管理 -->
    <div v-if="activeTab === 'major'" class="tab-content">
      <div class="toolbar">
        <el-button type="primary" @click="showMajorAddDialog">新增专业</el-button>
        <el-input
            v-model="majorFilters.name"
            placeholder="请输入专业名称"
            clearable
            style="width: 200px;"
        />
        <el-select v-model="majorFilters.discipline" placeholder="学科门类" clearable style="width: 140px;">
          <el-option 
            v-for="discipline in disciplineOptions" 
            :key="discipline" 
            :label="discipline" 
            :value="discipline" 
          />
        </el-select>
        <el-button type="primary" @click="loadMajorList">查询</el-button>
      </div>
      <el-table :data="majorList" v-loading="loading" border>
        <el-table-column type="index" label="序号" width="80" align="center" :index="(i) => i + 1" />
        <el-table-column prop="name" label="专业名称" width="180" />
        <el-table-column prop="majorId" label="专业 ID" width="150" />
        <el-table-column prop="discipline" label="学科门类" width="180" />
        <el-table-column prop="degree" label="学位" width="180" />
        <el-table-column prop="study_duration" label="学制 (年)" width="100" />
        <el-table-column prop="subject_requirement" label="选科要求" width="200" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="editMajor(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="deleteMajor(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrapper">
        <el-pagination
            v-model:current-page="majorPagination.pageNum"
            v-model:page-size="majorPagination.pageSize"
            :page-sizes="[10, 20, 50, 100]"
            :total="majorPagination.total"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleMajorSizeChange"
            @current-change="handleMajorCurrentChange"
        />
      </div>
    </div>

    <!-- 政策管理 -->
    <div v-if="activeTab === 'policy'" class="tab-content">
      <div class="toolbar">
        <el-button type="primary" @click="showPolicyAddDialog">新增政策</el-button>
        <el-input
            v-model="policyFilters.name"
            placeholder="请输入政策名称"
            clearable
            style="width: 200px;"
        />
        <el-select v-model="policyFilters.type" placeholder="政策类型" clearable style="width: 140px;">
          <el-option label="录取规则" value="录取规则" />
          <el-option label="招生计划" value="招生计划" />
          <el-option label="加分政策" value="加分政策" />
        </el-select>
        <el-button type="primary" @click="loadPolicyList">查询</el-button>
      </div>
      <el-table :data="policyList" v-loading="loading" border>
        <el-table-column type="index" label="序号" width="80" align="center" :index="(i) => i + 1" />
        <el-table-column prop="name" label="政策名称" />
        <el-table-column prop="policyId" label="政策 ID" width="120" />
        <el-table-column prop="type" label="类型" width="120" />
        <el-table-column prop="province" label="适用省份" width="100" />
        <el-table-column prop="issuing_authority" label="发布机构" width="150" />
        <el-table-column prop="effective_year" label="生效年份" width="100" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="editPolicy(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="deletePolicy(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrapper">
        <el-pagination
            v-model:current-page="policyPagination.pageNum"
            v-model:page-size="policyPagination.pageSize"
            :page-sizes="[10, 20, 50, 100]"
            :total="policyPagination.total"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handlePolicySizeChange"
            @current-change="handlePolicyCurrentChange"
        />
      </div>
    </div>

    <!-- 院校新增/编辑对话框 -->
    <el-dialog v-model="schoolDialogVisible" :title="isEdit ? '编辑院校' : '新增院校'" width="600">
      <el-form :model="schoolForm" label-width="120">
        <el-form-item label="院校名称">
          <el-input v-model="schoolForm.name" placeholder="如：北京大学" />
        </el-form-item>
        <el-form-item label="院校 ID">
          <el-input v-model="schoolForm.schoolId" placeholder="如：PKU" />
        </el-form-item>
        <el-form-item label="省份">
          <el-input v-model="schoolForm.province" placeholder="如：北京" />
        </el-form-item>
        <el-form-item label="城市">
          <el-input v-model="schoolForm.city" placeholder="如：北京市" />
        </el-form-item>
        <el-form-item label="办学性质">
          <el-select v-model="schoolForm.type" placeholder="请选择" style="width: 100%">
            <el-option label="公办" value="公办" />
            <el-option label="民办" value="民办" />
          </el-select>
        </el-form-item>
        <el-form-item label="类别">
          <el-select v-model="schoolForm.category" placeholder="请选择" style="width: 100%">
            <el-option label="综合类" value="综合类" />
            <el-option label="理工类" value="理工类" />
            <el-option label="师范类" value="师范类" />
          </el-select>
        </el-form-item>
        <el-form-item label="院校层次">
          <el-input v-model="schoolForm.rank" placeholder="如：985/211/双一流" />
        </el-form-item>
        <el-form-item label="录取批次">
          <el-select v-model="schoolForm.admission_batch" placeholder="如：本科批/专科批" style="width: 100%">
            <el-option label="本科批" value="本科批" />
            <el-option label="专科批" value="专科批" />
          </el-select>
        </el-form-item>
        <el-form-item label="建校年份">
          <el-input-number v-model="schoolForm.founded_year" :min="1800" :max="2030" style="width: 100%" />
        </el-form-item>
        <el-form-item label="地址">
          <el-input v-model="schoolForm.location" placeholder="详细地址" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="schoolDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitSchoolForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 专业新增/编辑对话框 -->
    <el-dialog v-model="majorDialogVisible" :title="isEdit ? '编辑专业' : '新增专业'" width="600">
      <el-form :model="majorForm" label-width="120">
        <el-form-item label="专业名称">
          <el-input v-model="majorForm.name" placeholder="如：软件工程" />
        </el-form-item>
        <el-form-item label="专业 ID">
          <el-input v-model="majorForm.majorId" placeholder="如：SE-WFU" />
        </el-form-item>
        <el-form-item label="学科门类">
          <el-select v-model="majorForm.discipline" placeholder="请选择" style="width: 100%">
            <el-option 
              v-for="discipline in disciplineOptions" 
              :key="discipline" 
              :label="discipline" 
              :value="discipline" 
            />
          </el-select>
        </el-form-item>
        <el-form-item label="学位">
          <el-input v-model="majorForm.degree" placeholder="如：工学学士" />
        </el-form-item>
        <el-form-item label="学制 (年)">
          <el-input-number v-model="majorForm.study_duration" :min="3" :max="8" style="width: 100%" />
        </el-form-item>
        <el-form-item label="选科要求">
          <el-input v-model="majorForm.subject_requirement" placeholder="如：物理、化学 (2 科必选)" />
        </el-form-item>
        <el-form-item label="专业等级">
          <el-input v-model="majorForm.major_level" placeholder="如：普通专业" />
        </el-form-item>
        <el-form-item label="所属院校" v-if="!isEdit">
          <el-select v-model="selectedSchoolId" placeholder="请选择院校" style="width: 100%" filterable>
            <el-option
                v-for="school in schoolOptions"
                :key="school.schoolId"
                :label="`${school.name} (${school.schoolId})`"
                :value="school.schoolId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="录取批次" v-if="!isEdit">
          <el-input v-model="majorRelationForm.admission_batch" placeholder="如：本科批" />
        </el-form-item>
        <el-form-item label="招生年份" v-if="!isEdit">
          <el-input-number v-model="majorRelationForm.year" :min="2020" :max="2030" style="width: 100%" />
        </el-form-item>
        <el-form-item label="招生名额" v-if="!isEdit">
          <el-input-number v-model="majorRelationForm.enrollment_quota" :min="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="录取位次" v-if="!isEdit">
          <el-input v-model="majorRelationForm.admission_rank" placeholder="如：100000" />
        </el-form-item>
        <el-form-item label="录取分数" v-if="!isEdit">
          <el-input v-model="majorRelationForm.admission_score" placeholder="如：480" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="majorDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitMajorForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 政策新增/编辑对话框 -->
    <el-dialog v-model="policyDialogVisible" :title="isEdit ? '编辑政策' : '新增政策'" width="600">
      <el-form :model="policyForm" label-width="120">
        <el-form-item label="政策名称">
          <el-input v-model="policyForm.name" placeholder="如：2024 年山东高考招生规则" />
        </el-form-item>
        <el-form-item label="政策 ID">
          <el-input v-model="policyForm.policyId" placeholder="如：ADR-2024" />
        </el-form-item>
        <el-form-item label="政策类型">
          <el-select v-model="policyForm.type" placeholder="请选择" style="width: 100%">
            <el-option label="录取规则" value="录取规则" />
            <el-option label="招生计划" value="招生计划" />
            <el-option label="加分政策" value="加分政策" />
          </el-select>
        </el-form-item>
        <el-form-item label="适用省份">
          <el-input v-model="policyForm.province" placeholder="如：山东" />
        </el-form-item>
        <el-form-item label="发布机构">
          <el-input v-model="policyForm.issuing_authority" placeholder="如：山东省教育考试院" />
        </el-form-item>
        <el-form-item label="生效年份">
          <el-input-number v-model="policyForm.effective_year" :min="2020" :max="2030" style="width: 100%" />
        </el-form-item>
        <el-form-item label="适用范围">
          <el-input v-model="policyForm.scope" placeholder="如：山东省全体高考考生" />
        </el-form-item>
        <el-form-item label="政策描述">
          <el-input v-model="policyForm.description" type="textarea" :rows="3" placeholder="政策详细描述" />
        </el-form-item>
        <el-form-item label="关联对象" v-if="!isEdit">
          <el-select v-model="policyRelationType" placeholder="请选择关联类型" style="width: 100%">
            <el-option label="院校" value="school" />
            <el-option label="专业" value="major" />
          </el-select>
        </el-form-item>
        <el-form-item label="选择院校" v-if="!isEdit && policyRelationType === 'school'">
          <el-select v-model="selectedSchoolId" placeholder="请选择院校" style="width: 100%" filterable>
            <el-option
                v-for="school in schoolOptions"
                :key="school.schoolId"
                :label="`${school.name} (${school.schoolId})`"
                :value="school.schoolId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="选择专业" v-if="!isEdit && policyRelationType === 'major'">
          <el-select v-model="selectedMajorId" placeholder="请选择专业" style="width: 100%" filterable>
            <el-option
                v-for="major in majorOptions"
                :key="major.id"
                :label="`${major.name} (${major.majorId})`"
                :value="major.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="关系年份" v-if="!isEdit">
          <el-input-number v-model="policyRelationForm.year" :min="2020" :max="2030" style="width: 100%" />
        </el-form-item>
        <el-form-item label="关系描述" v-if="!isEdit && policyRelationType === 'school'">
          <el-input v-model="policyRelationForm.description" type="textarea" :rows="2" placeholder="政策对院校的适用说明" />
        </el-form-item>
        <el-form-item label="关系描述" v-if="!isEdit && policyRelationType === 'major'">
          <el-input v-model="policyRelationForm.rule" type="textarea" :rows="2" placeholder="政策对专业的约束说明" />
        </el-form-item>
        <el-form-item label="适用范围" v-if="!isEdit">
          <el-input v-model="policyRelationForm.scope" placeholder="如：山东省内大学所有专业" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="policyDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitPolicyForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getAdminKnowledgeList, addKnowledge, updateKnowledge, deleteKnowledge, getAllMajorDisciplines } from '@/api'
import { ElMessage, ElMessageBox } from 'element-plus'

const activeTab = ref('school')
const loading = ref(false)

// ========== 院校管理相关 ==========
const schoolList = ref([])
const schoolFilters = ref({
  name: '',
  province: ''
})
const schoolPagination = ref({
  pageNum: 1,
  pageSize: 20,
  total: 0
})
const schoolDialogVisible = ref(false)
const isEdit = ref(false)
const schoolForm = reactive({
  id: null,
  name: '',
  schoolId: '',
  province: '',
  city: '',
  type: '',
  category: '',
  rank: '',
  founded_year: null,
  location: '',
  admission_batch: ''
})
const schoolOptions = ref([])

onMounted(() => {
  loadSchoolList()
})

async function loadSchoolList() {
  loading.value = true
  try {
    const params = {
      pageNum: schoolPagination.value.pageNum,
      pageSize: schoolPagination.value.pageSize,
      ...schoolFilters.value
    }
    const res = await getAdminKnowledgeList({ ...params, nodeType: 'School' })
    schoolList.value = res?.list ?? res?.data?.list ?? []
    schoolPagination.value.total = res?.total ?? res?.data?.total ?? 0

    await loadSchoolOptions()
  } catch (error) {
    console.error('加载院校列表失败:', error)
    schoolList.value = []
  } finally {
    loading.value = false
  }
}

// 单独提取为函数
async function loadSchoolOptions() {
  if (schoolOptions.value.length > 0) return  // 已加载则跳过

  try {
    const allSchools = await getAdminKnowledgeList({ pageNum: 1, pageSize: 200, nodeType: 'School' })
    schoolOptions.value = allSchools?.list ?? allSchools?.data?.list ?? []
  } catch (error) {
    console.error('加载院校选项失败:', error)
  }
}


function showSchoolAddDialog() {
  isEdit.value = false
  Object.assign(schoolForm, {
    id: null,
    name: '',
    schoolId: '',
    province: '',
    city: '',
    type: '',
    category: '',
    rank: '',
    founded_year: null,
    location: ''
  })
  schoolDialogVisible.value = true
}

function editSchool(row) {
  isEdit.value = true
  Object.assign(schoolForm, row)
  schoolDialogVisible.value = true
}

async function submitSchoolForm() {
  try {
    if (isEdit.value) {
      await updateKnowledge({ nodeType: 'School', ...schoolForm })
      ElMessage.success('编辑成功')
    } else {
      await addKnowledge({ nodeType: 'School', ...schoolForm })
      ElMessage.success('新增成功')
    }
    schoolDialogVisible.value = false
    loadSchoolList()
  } catch (error) {
    ElMessage.error(isEdit.value ? '编辑失败' : '新增失败')
  }
}

async function deleteSchool(row) {
  await ElMessageBox.confirm('确定删除该院校？', '提示', { type: 'warning' })
  try {
    await deleteKnowledge({ id: row.id, nodeType: 'School' })
    ElMessage.success('删除成功')
    loadSchoolList()
  } catch (error) {
    ElMessage.error('删除失败')
  }
}

function handleSchoolSizeChange(size) {
  schoolPagination.value.pageSize = size
  schoolPagination.value.pageNum = 1
  loadSchoolList()
}

function handleSchoolCurrentChange(page) {
  schoolPagination.value.pageNum = page
  loadSchoolList()
}

// ========== 专业管理相关 ==========
const majorList = ref([])
const majorFilters = ref({
  name: '',
  discipline: ''
})
const majorPagination = ref({
  pageNum: 1,
  pageSize: 20,
  total: 0
})
const majorDialogVisible = ref(false)
const majorForm = reactive({
  id: null,
  name: '',
  majorId: '',
  discipline: '',
  degree: '',
  study_duration: 4,
  subject_requirement: '',
  major_level: ''
})
const majorRelationForm = reactive({
  admission_batch: '',
  year: new Date().getFullYear(),
  enrollment_quota: 1,
  admission_rank: '',
  admission_score: ''
})
const selectedSchoolId = ref(null)
const majorOptions = ref([])
const disciplineOptions = ref([]) // 学科门类选项

async function loadMajorList() {
  loading.value = true
  try {
    const params = {
      pageNum: majorPagination.value.pageNum,
      pageSize: majorPagination.value.pageSize,
      ...majorFilters.value
    }
    const res = await getAdminKnowledgeList({ ...params, nodeType: 'Major' })
    majorList.value = res?.list ?? res?.data?.list ?? []
    majorPagination.value.total = res?.total ?? res?.data?.total ?? 0

    // 加载专业选项（用于政策的下拉框）
    if (majorOptions.value.length === 0) {
      const allMajors = await getAdminKnowledgeList({ nodeType: 'Major', pageSize: 1000 })
      majorOptions.value = allMajors?.list ?? allMajors?.data?.list ?? []
    }
    
    // 加载学科门类选项
    if (disciplineOptions.value.length === 0) {
      const res = await getAllMajorDisciplines()
      disciplineOptions.value = res?.data || []
    }
  } catch (error) {
    console.error('加载专业列表失败:', error)
    majorList.value = []
  } finally {
    loading.value = false
  }
}

function showMajorAddDialog() {
  isEdit.value = false
  Object.assign(majorForm, {
    id: null,
    name: '',
    majorId: '',
    discipline: '',
    degree: '',
    study_duration: 4,
    subject_requirement: '',
    major_level: ''
  })
  Object.assign(majorRelationForm, {
    admission_batch: '',
    year: new Date().getFullYear(),
    enrollment_quota: 1,
    admission_rank: '',
    admission_score: ''
  })
  selectedSchoolId.value = null
  majorDialogVisible.value = true
}

function editMajor(row) {
  isEdit.value = true
  Object.assign(majorForm, row)
  majorDialogVisible.value = true
}

async function submitMajorForm() {
  try {
    if (isEdit.value) {
      await updateKnowledge({ nodeType: 'Major', ...majorForm })
      ElMessage.success('编辑成功')
    } else {
      if (!selectedSchoolId.value) {
        ElMessage.warning('请选择所属院校')
        return
      }
      // 新增专业时需要构建 HAS_MAJOR 关系
      await addKnowledge({
        nodeType: 'Major',
        ...majorForm,
        schoolId: selectedSchoolId.value,
        relation: 'HAS_MAJOR',
        ...majorRelationForm
      })
      ElMessage.success('新增成功')
    }
    majorDialogVisible.value = false
    loadMajorList()
  } catch (error) {
    ElMessage.error(isEdit.value ? '编辑失败' : '新增失败')
  }
}

async function deleteMajor(row) {
  await ElMessageBox.confirm('确定删除该专业？', '提示', { type: 'warning' })
  try {
    await deleteKnowledge({ id: row.id, nodeType: 'Major' })
    ElMessage.success('删除成功')
    loadMajorList()
  } catch (error) {
    ElMessage.error('删除失败')
  }
}

function handleMajorSizeChange(size) {
  majorPagination.value.pageSize = size
  majorPagination.value.pageNum = 1
  loadMajorList()
}

function handleMajorCurrentChange(page) {
  majorPagination.value.pageNum = page
  loadMajorList()
}

// ========== 政策管理相关 ==========
const policyList = ref([])
const policyFilters = ref({
  name: '',
  type: ''
})
const policyPagination = ref({
  pageNum: 1,
  pageSize: 20,
  total: 0
})
const policyDialogVisible = ref(false)
const policyForm = reactive({
  id: null,
  name: '',
  policyId: '',
  type: '',
  province: '',
  issuing_authority: '',
  effective_year: null,
  scope: '',
  description: ''
})
const policyRelationType = ref('school') // school 或 major
const policyRelationForm = reactive({
  year: new Date().getFullYear(),
  description: '',
  rule: '',
  scope: ''
})
const selectedMajorId = ref(null)

async function loadPolicyList() {
  loading.value = true
  try {
    const params = {
      pageNum: policyPagination.value.pageNum,
      pageSize: policyPagination.value.pageSize,
      ...policyFilters.value
    }
    const res = await getAdminKnowledgeList({ ...params, nodeType: 'Policy' })
    policyList.value = res?.list ?? res?.data?.list ?? []
    policyPagination.value.total = res?.total ?? res?.data?.total ?? 0
  } catch (error) {
    console.error('加载政策列表失败:', error)
    policyList.value = []
  } finally {
    loading.value = false
  }
}

function showPolicyAddDialog() {
  isEdit.value = false
  Object.assign(policyForm, {
    id: null,
    name: '',
    policyId: '',
    type: '',
    province: '',
    issuing_authority: '',
    effective_year: null,
    scope: '',
    description: ''
  })
  Object.assign(policyRelationForm, {
    year: new Date().getFullYear(),
    description: '',
    rule: '',
    scope: ''
  })
  policyRelationType.value = 'school'
  selectedSchoolId.value = null
  selectedMajorId.value = null
  policyDialogVisible.value = true
}

function editPolicy(row) {
  isEdit.value = true
  Object.assign(policyForm, row)
  policyDialogVisible.value = true
}

async function submitPolicyForm() {
  try {
    if (isEdit.value) {
      await updateKnowledge({ nodeType: 'Policy', ...policyForm })
      ElMessage.success('编辑成功')
    } else {
      const relationType = policyRelationType.value === 'school' ? 'APPLIES_POLICY' : 'SUBJECT_TO_POLICY'
      const targetId = policyRelationType.value === 'school' ? selectedSchoolId.value : selectedMajorId.value

      if (!targetId) {
        ElMessage.warning('请选择关联对象')
        return
      }

      await addKnowledge({
        nodeType: 'Policy',
        ...policyForm,
        targetId: targetId,
        relation: relationType,
        ...policyRelationForm
      })
      ElMessage.success('新增成功')
    }
    policyDialogVisible.value = false
    loadPolicyList()
  } catch (error) {
    ElMessage.error(isEdit.value ? '编辑失败' : '新增失败')
  }
}

async function deletePolicy(row) {
  await ElMessageBox.confirm('确定删除该政策？', '提示', { type: 'warning' })
  try {
    await deleteKnowledge({ id: row.id, nodeType: 'Policy' })
    ElMessage.success('删除成功')
    loadPolicyList()
  } catch (error) {
    ElMessage.error('删除失败')
  }
}

function handlePolicySizeChange(size) {
  policyPagination.value.pageSize = size
  policyPagination.value.pageNum = 1
  loadPolicyList()
}

function handlePolicyCurrentChange(page) {
  policyPagination.value.pageNum = page
  loadPolicyList()
}

// ========== 通用方法 ==========
function handleTabChange(tab) {
  if (tab === 'school') {
    loadSchoolList()
  } else if (tab === 'major') {
    loadMajorList()
  } else if (tab === 'policy') {
    loadPolicyList()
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

.tab-content {
  margin-top: 20px;
}

.toolbar {
  margin-bottom: 16px;
  display: flex;
  gap: 12px;
  align-items: center;
}

.pagination-wrapper {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
