<template>
  <div class="admin-layout">
    <AppHeader />
    <div class="admin-body">
      <aside class="admin-sidebar">
        <div class="sidebar-title">管理后台</div>
        <el-menu
          :default-active="$route.path"
          router
          class="admin-menu"
        >
          <el-menu-item index="/admin/users">
            <el-icon><User /></el-icon>
            <span>用户管理</span>
          </el-menu-item>
          <el-menu-item index="/admin/model-config">
            <el-icon><Setting /></el-icon>
            <span>模型配置</span>
          </el-menu-item>
          <el-menu-item index="/admin/knowledge">
            <el-icon><Connection /></el-icon>
            <span>知识图谱管理</span>
          </el-menu-item>
          <el-menu-item index="/admin/logs">
            <el-icon><Document /></el-icon>
            <span>咨询日志</span>
          </el-menu-item>
          <el-menu-item index="/admin/permissions">
            <el-icon><Key /></el-icon>
            <span>系统权限</span>
          </el-menu-item>
        </el-menu>
      </aside>
      <main class="admin-main">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { User, Setting, Connection, Document, Key } from '@element-plus/icons-vue'
import AppHeader from '@/components/AppHeader.vue'
</script>

<style scoped>
.admin-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.admin-body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.admin-sidebar {
  width: 220px;
  background: var(--color-bg-elevated);
  border-right: 1px solid var(--color-border);
}

.sidebar-title {
  padding: 20px;
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text);
}

.admin-menu {
  border-right: none;
}

.admin-main {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}
</style>
