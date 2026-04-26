<template>
  <div class="graph-container">
    <AppHeader />
    <!-- 顶部操作栏 -->
    <div class="graph-header">
      <h2>高考院校 - 专业知识图谱</h2>
      <div class="graph-controls">
        <!-- 搜索区域 -->
        <div class="search-area">
          <el-select v-model="searchType" placeholder="搜索类型" style="width: 120px;">
            <el-option label="仅学校" value="school" />
            <el-option label="学校 + 专业" value="school_major" />
          </el-select>
          <el-input
              v-model="searchQuery.school"
              placeholder="请输入学校名称"
              clearable
              style="width: 200px;"
          />
          <el-input
              v-if="searchType === 'school_major'"
              v-model="searchQuery.major"
              placeholder="请输入专业名称"
              clearable
              style="width: 200px; margin-left: 8px;"
          />
          <el-button type="primary" @click="handleSearch" :loading="searchLoading">
            搜索
          </el-button>
        </div>
        <button @click="refreshGraph" class="btn-refresh">刷新数据</button>
        <select v-model="filterType" @change="filterGraph" class="select-filter">
          <option value="all">全部节点</option>
          <option value="School">仅显示院校</option>
          <option value="Major">仅显示专业</option>
          <option value="Policy">仅显示政策</option>
        </select>
      </div>
    </div>

    <!-- 图谱可视化容器 -->
    <div id="network" class="network-container"></div>

    <!-- 分页控件 -->
    <div class="pagination-container">
      <el-pagination
          v-model:current-page="pagination.pageNum"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
      />
    </div>

    <!-- 节点详情弹窗 -->
    <teleport to="body">
      <div v-if="nodeDetail.visible" class="node-detail-modal">
        <div class="modal-content">
          <span class="close-btn" @click="nodeDetail.visible = false">&times;</span>
          <h3>{{ nodeDetail.title }}</h3>
          <div class="detail-props">
            <div v-for="(value, key) in nodeDetail.properties" :key="key" class="prop-item">
              <span class="prop-key">{{ formatPropKey(key) }}：</span>
              <span class="prop-value">{{ value }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 关系详情提示 -->
      <div
          v-if="edgeDetail.visible"
          class="edge-detail-tooltip"
          :style="{ top: `${edgeDetail.y}px`, left: `${edgeDetail.x}px` }"
      >
        <div class="tooltip-content">
          <h4>{{ edgeDetail.label }}</h4>
          <div v-for="(value, key) in edgeDetail.properties" :key="key" class="prop-item">
            <span class="prop-key">{{ formatPropKey(key) }}：</span>
            <span class="prop-value">{{ value }}</span>
          </div>
        </div>
      </div>
    </teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { Network } from 'vis-network'
import { DataSet } from 'vis-data/peer'
import AppHeader from '@/components/AppHeader.vue'
import { getKnowledgeGraph } from '@/api'

// 响应式数据
const filterType = ref('all')
const rawNodes = ref([])
const rawEdges = ref([])
const nodes = ref(new DataSet())
const edges = ref(new DataSet())
const network = ref(null)

// 搜索相关
const searchType = ref('school')
const searchQuery = ref({
  school: '',
  major: ''
})
const searchLoading = ref(false)

// 分页相关
const pagination = ref({
  pageNum: 1,
  pageSize: 20,
  total: 0
})

// 节点详情弹窗
const nodeDetail = ref({
  visible: false,
  title: '',
  properties: {}
})

// 关系详情提示
const edgeDetail = ref({
  visible: false,
  label: '',
  properties: {},
  x: 0,
  y: 0
})

// 计算容器高度
const calculateContainerHeight = () => {
  const windowHeight = window.innerHeight
  const headerHeight = 70
  const paginationHeight = 64
  return windowHeight - headerHeight - paginationHeight - 40
}

// 加载后端数据
const loadGraphData = async (isSearch = false) => {
  try {
    const params = {
      pageNum: pagination.value.pageNum,
      pageSize: pagination.value.pageSize
    }

    // 如果是搜索模式，添加搜索参数
    if (isSearch) {
      if (searchType.value === 'school' && searchQuery.value.school) {
        params.schoolName = searchQuery.value.school
      } else if (searchType.value === 'school_major') {
        if (searchQuery.value.school) {
          params.schoolName = searchQuery.value.school
        }
        if (searchQuery.value.major) {
          params.majorName = searchQuery.value.major
        }
      }
    }

    const res = await getKnowledgeGraph(params)
    console.log('知识图谱接口返回数据:', res)

    // 处理不同的返回数据结构
    let nodesData = []
    let edgesData = []
    let total = 0

    if (res && typeof res === 'object') {
      // 获取总数（从不同的可能位置）
      total = res.total ?? res.data?.total ?? res.page?.total ?? 0

      // 情况 1: 直接返回 { nodes: [...], edges: [...] }
      if (Array.isArray(res.nodes) && Array.isArray(res.edges)) {
        nodesData = res.nodes
        edgesData = res.edges
      }
      // 情况 2: 返回 { data: { nodes: [...], edges: [...] } }
      else if (res.data && Array.isArray(res.data.nodes) && Array.isArray(res.data.edges)) {
        nodesData = res.data.nodes
        edgesData = res.data.edges
      }
      // 情况 3: 其他嵌套结构
      else {
        for (const key in res) {
          if (Array.isArray(res[key]?.nodes) && Array.isArray(res[key]?.edges)) {
            nodesData = res[key].nodes
            edgesData = res[key].edges
            break
          }
        }
      }
    }

    // 更新分页总数
    if (!isSearch || nodesData.length > 0) {
      pagination.value.total = total || nodesData.length
    }

    // 如果没有获取到数据，使用模拟数据
    if (nodesData.length === 0 || edgesData.length === 0) {
      console.warn('未获取到有效数据，使用模拟数据')
      useMockData()
      return
    }

    rawNodes.value = nodesData
    rawEdges.value = edgesData
    updateGraphData(rawNodes.value, rawEdges.value)
  } catch (error) {
    console.error('加载图谱数据失败：', error)
    // 使用模拟数据
    useMockData()
  }
}

// 使用模拟数据
const useMockData = () => {
  rawNodes.value = [
    { id: '1', label: '清华大学', group: 'School', properties: { province: '北京', type: '985/211' } },
    { id: '2', label: '北京大学', group: 'School', properties: { province: '北京', type: '985/211' } },
    { id: '3', label: '计算机科学与技术', group: 'Major', properties: { degree: '本科', discipline: '工学' } },
    { id: '4', label: '人工智能', group: 'Major', properties: { degree: '本科', discipline: '工学' } },
    { id: '5', label: '强基计划', group: 'Policy', properties: { year: '2020' } }
  ]
  rawEdges.value = [
    { id: 'e1', from: '1', to: '3', label: '开设', properties: {} },
    { id: 'e2', from: '1', to: '4', label: '开设', properties: {} },
    { id: 'e3', from: '2', to: '3', label: '开设', properties: {} },
    { id: 'e4', from: '2', to: '4', label: '开设', properties: {} },
    { id: 'e5', from: '3', to: '4', label: '相关', properties: {} },
    { id: 'e6', from: '5', to: '1', label: '适用', properties: {} }
  ]
  updateGraphData(rawNodes.value, rawEdges.value)
  pagination.value.total = 5
}

// 初始化图谱配置
const initNetwork = () => {
  const container = document.getElementById('network')
  if (!container) return

  // 设置容器高度（固定像素值）
  const height = calculateContainerHeight()
  container.style.height = height + 'px'
  container.style.width = '100%'

  console.log('图谱容器高度:', height + 'px')

  // 图谱配置项
  const options = {
    interaction: {
      dragNodes: true,
      dragView: true,
      zoomView: true,
      hover: true
    },
    layout: {
      randomSeed: 42,
      improvedLayout: true,
      hierarchical: false
    },
    nodes: {
      shape: 'ellipse',
      size: 30,
      font: {
        size: 14,
        color: '#ffffff',
        face: 'Microsoft YaHei'
      },
      borderWidth: 2
    },
    edges: {
      width: 2,
      color: {
        color: '#888888',
        highlight: '#4285F4'
      },
      labelHighlightBold: true,
      font: {
        size: 12,
        color: '#333333',
        face: 'Microsoft YaHei'
      },
      arrows: {
        to: {
          enabled: true,
          scaleFactor: 0.8
        }
      }
    },
    manipulation: {
      enabled: false
    }
  }

  // 创建图谱实例
  network.value = new Network(container, { nodes: nodes.value, edges: edges.value }, options)

  // 点击事件处理
  network.value.on('click', (params) => {
    if (params.nodes.length === 0 && params.edges.length === 0) {
      nodeDetail.value.visible = false
      edgeDetail.value.visible = false
      return
    }

    if (params.nodes.length > 0 && params.edges.length === 0) {
      const nodeId = params.nodes[0]
      const node = rawNodes.value.find(n => n.id === nodeId)
      if (node) {
        const nodeTypeMap = {
          School: '院校',
          Major: '专业',
          Policy: '政策',
          Path: '升学路径'
        }
        nodeDetail.value = {
          visible: true,
          title: `${nodeTypeMap[node.group] || '节点'}：${node.label}`,
          properties: node.properties || {}
        }
        edgeDetail.value.visible = false
      }
    } else if (params.edges.length > 0 && params.nodes.length === 0) {
      const edgeId = params.edges[0]
      const edge = rawEdges.value.find(e => e.id === edgeId)
      if (edge) {
        edgeDetail.value = {
          visible: true,
          label: `关系：${edge.label}`,
          properties: edge.properties || {},
          x: params.pointer.DOM.x + 10,
          y: params.pointer.DOM.y + 10
        }
        nodeDetail.value.visible = false
      }
    } else if (params.nodes.length > 0 && params.edges.length > 0) {
      const nodeId = params.nodes[0]
      const node = rawNodes.value.find(n => n.id === nodeId)
      if (node) {
        const nodeTypeMap = {
          School: '院校',
          Major: '专业',
          Policy: '政策',
          Path: '升学路径'
        }
        nodeDetail.value = {
          visible: true,
          title: `${nodeTypeMap[node.group] || '节点'}：${node.label}`,
          properties: node.properties || {}
        }
        edgeDetail.value.visible = false
      }
    }
  })

  network.value.on('blur', () => {
    edgeDetail.value.visible = false
  })
}

// 更新图谱数据
const updateGraphData = (nodesData, edgesData) => {
  const formattedNodes = nodesData.map(node => ({
    id: node.id,
    label: node.label,
    group: node.group,
    color: {
      background: getNodeColor(node.group),
      border: getNodeBorderColor(node.group),
      highlight: {
        background: getNodeHighlightColor(node.group)
      }
    }
  }))

  const formattedEdges = edgesData.map(edge => ({
    id: edge.id,
    from: edge.from,
    to: edge.to,
    label: edge.label,
    title: formatEdgeTooltip(edge.properties)
  }))

  nodes.value.clear()
  nodes.value.add(formattedNodes)
  edges.value.clear()
  edges.value.add(formattedEdges)
}

// 获取节点颜色
const getNodeColor = (group) => {
  const colorMap = {
    School: '#4285F4',
    Major: '#0F9D58',
    Policy: '#DB4437',
    Path: '#F4B400'
  }
  return colorMap[group] || '#999999'
}

// 获取节点边框颜色
const getNodeBorderColor = (group) => {
  const colorMap = {
    School: '#2067c2',
    Major: '#0b7d44',
    Policy: '#b3362b',
    Path: '#c99300'
  }
  return colorMap[group] || '#777777'
}

// 获取节点高亮颜色
const getNodeHighlightColor = (group) => {
  const colorMap = {
    School: '#5a9bf5',
    Major: '#21c978',
    Policy: '#e5564a',
    Path: '#ffc933'
  }
  return colorMap[group] || '#bbbbbb'
}

// 筛选图谱数据
const filterGraph = () => {
  if (filterType.value === 'all') {
    updateGraphData(rawNodes.value, rawEdges.value)
  } else {
    const filteredNodes = rawNodes.value.filter(node => node.group === filterType.value)
    const nodeIds = filteredNodes.map(node => node.id)
    const filteredEdges = rawEdges.value.filter(edge =>
        nodeIds.includes(edge.from) && nodeIds.includes(edge.to)
    )
    updateGraphData(filteredNodes, filteredEdges)
  }
}

// 刷新图谱数据
const refreshGraph = () => {
  filterType.value = 'all'
  searchQuery.value = { school: '', major: '' }
  pagination.value.pageNum = 1
  loadGraphData(false)
}

// 处理搜索
const handleSearch = () => {
  // 验证搜索条件
  if (searchType.value === 'school' && !searchQuery.value.school) {
    alert('请输入学校名称')
    return
  }
  if (searchType.value === 'school_major' && !searchQuery.value.school && !searchQuery.value.major) {
    alert('请至少输入学校名称或专业名称')
    return
  }

  searchLoading.value = true
  pagination.value.pageNum = 1
  loadGraphData(true).finally(() => {
    searchLoading.value = false
  })
}

// 分页大小变化
const handleSizeChange = (size) => {
  pagination.value.pageSize = size
  pagination.value.pageNum = 1
  loadGraphData(searchQuery.value.school || searchQuery.value.major)
}

// 页码变化
const handleCurrentChange = (page) => {
  pagination.value.pageNum = page
  loadGraphData(searchQuery.value.school || searchQuery.value.major)
}

// 格式化属性名
const formatPropKey = (key) => {
  const keyMap = {
    schoolId: '院校 ID',
    province: '省份',
    city: '城市',
    founded_year: '建校年份',
    rank: '院校层次',
    category: '类别',
    type: '办学性质',
    majorId: '专业 ID',
    degree: '学位',
    discipline: '学科门类',
    study_duration: '学制 (年)',
    subject_requirement: '选科要求',
    admission_batch: '录取批次',
    enrollment_quota: '招生名额',
    year: '年份',
    admission_rank: '录取位次',
    admission_score: '录取分数',
    policyId: '政策 ID',
    issuing_authority: '发布机关',
    scope: '适用人群',
    description: '描述',
    effective_year: '有效期限',
    rule: '规则'
  }
  return keyMap[key] || key.replace('_', ' ')
}

// 格式化关系提示
const formatEdgeTooltip = (properties) => {
  if (!properties) return ''
  return Object.entries(properties)
      .map(([k, v]) => `${formatPropKey(k)}：${v}`)
      .join('\n')
}

// 生命周期钩子
onMounted(() => {
  initNetwork()
  loadGraphData()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  if (network.value) {
    network.value.destroy()
    network.value = null
  }
  window.removeEventListener('resize', handleResize)
})

// 窗口大小变化时重新调整图谱
const handleResize = () => {
  const container = document.getElementById('network')
  if (container) {
    const height = calculateContainerHeight()
    container.style.height = height + 'px'
    console.log('窗口大小变化，新高度:', height + 'px')
  }
  if (network.value) {
    network.value.fit()
  }
}

watch(filterType, (newVal) => {
  if (rawNodes.value.length > 0) {
    filterGraph()
  }
})
</script>

<style scoped>
/* 整体容器 */
.graph-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f5f7fa;
}

/* 顶部栏 */
.graph-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background-color: #ffffff;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  flex-shrink: 0;
}

.graph-header h2 {
  margin: 0;
  color: #333;
  font-size: 18px;
}

.graph-controls {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}

/* 搜索区域样式 */
.search-area {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-right: 10px;
}

.btn-refresh {
  padding: 6px 12px;
  background-color: #4285F4;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.2s;
}

.btn-refresh:hover {
  background-color: #2067c2;
}

.select-filter {
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  color: #333;
}

/* 图谱容器 - 移除所有高度相关样式，完全由 JS 控制 */
.network-container {
  width: 100%;
  /* 高度在 JS 中动态设置，不使用 CSS */
}

/* 分页容器 */
.pagination-container {
  display: flex;
  justify-content: center;
  padding: 16px 0;
  background-color: #ffffff;
  border-top: 1px solid #e8e8e8;
  flex-shrink: 0;
}

/* 节点详情弹窗 */
.node-detail-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0,0,0,0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
}

.modal-content {
  background-color: white;
  padding: 20px;
  border-radius: 8px;
  width: 400px;
  max-width: 90%;
  max-height: 80vh;
  overflow-y: auto;
  position: relative;
}

.close-btn {
  position: absolute;
  top: 10px;
  right: 15px;
  font-size: 20px;
  cursor: pointer;
  color: #666;
  transition: color 0.2s;
}

.close-btn:hover {
  color: #333;
}

/* 关系详情提示 */
.edge-detail-tooltip {
  position: absolute;
  background-color: white;
  padding: 10px 15px;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  z-index: 101;
  max-width: 300px;
  font-size: 14px;
}

/* 属性项样式 */
.detail-props, .tooltip-content {
  margin-top: 10px;
}

.prop-item {
  display: flex;
  margin: 8px 0;
  font-size: 14px;
}

.prop-key {
  color: #666;
  min-width: 80px;
  font-weight: 500;
}

.prop-value {
  color: #333;
  flex: 1;
}
</style>
