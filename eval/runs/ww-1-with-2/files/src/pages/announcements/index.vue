<script lang="ts" setup>
import { formatDateTime } from "@@/utils/datetime"
import { useAnnouncements } from "./composables/useAnnouncements"

defineOptions({
  // 命名当前组件
  name: "Announcements"
})

const { isLoading, error, announcements, pinnedOnly, paginationData, handlePinnedChange } = useAnnouncements()
</script>

<template>
  <div class="app-container">
    <el-card shadow="never" class="toolbar-wrapper">
      <el-switch v-model="pinnedOnly" active-text="仅看置顶" @change="handlePinnedChange" />
    </el-card>
    <div v-loading="isLoading" class="list-wrapper">
      <el-card v-for="item in announcements" :key="item.id" shadow="hover" class="announcement-card">
        <div class="announcement-title">
          <el-tag v-if="item.pinned" type="danger" effect="plain" disable-transitions>
            置顶
          </el-tag>
          <span>{{ item.title }}</span>
        </div>
        <div class="announcement-meta">
          <span>{{ item.author }}</span>
          <span>{{ formatDateTime(item.publishedAt) }}</span>
        </div>
      </el-card>
      <el-empty v-if="!isLoading && announcements.length === 0" :description="error ? '加载失败' : '暂无公告'" />
    </div>
    <div class="pager-wrapper">
      <el-pagination
        v-model:current-page="paginationData.currentPage"
        v-model:page-size="paginationData.pageSize"
        :page-sizes="paginationData.pageSizes"
        :total="paginationData.total"
        :layout="paginationData.layout"
        background
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.toolbar-wrapper {
  margin-bottom: 20px;
}

.list-wrapper {
  min-height: 200px;
  margin-bottom: 20px;
}

.announcement-card {
  margin-bottom: 12px;
}

.announcement-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
}

.announcement-meta {
  display: flex;
  gap: 16px;
  margin-top: 8px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.pager-wrapper {
  display: flex;
  justify-content: flex-end;
}
</style>
