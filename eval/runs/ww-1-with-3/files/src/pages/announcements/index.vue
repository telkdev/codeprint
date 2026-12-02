<script lang="ts" setup>
import { formatDateTime } from "@@/utils/datetime"
import { useAnnouncements } from "@/pages/announcements/composables/useAnnouncements"

defineOptions({
  name: "Announcements"
})

const { isLoading, error, announcements, pinnedOnly, paginationData, handlePinnedChange } = useAnnouncements()
</script>

<template>
  <div class="app-container">
    <div class="toolbar-wrapper">
      <el-switch v-model="pinnedOnly" active-text="仅看置顶" :disabled="isLoading" @change="handlePinnedChange" />
    </div>
    <div v-loading="isLoading" class="list-wrapper">
      <el-card v-for="item in announcements" :key="item.id" shadow="never" class="announcement-card">
        <template #header>
          <div class="card-header">
            <el-tag v-if="item.pinned" type="danger" effect="plain" disable-transitions>
              置顶
            </el-tag>
            <span class="title">{{ item.title }}</span>
          </div>
        </template>
        <div class="meta">
          <span>作者：{{ item.author }}</span>
          <span>发布时间：{{ formatDateTime(item.publishedAt) }}</span>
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
  display: flex;
  justify-content: flex-end;
  margin-bottom: 20px;
}

.list-wrapper {
  min-height: 200px;
  margin-bottom: 20px;
}

.announcement-card {
  margin-bottom: 12px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  .title {
    font-weight: 600;
  }
}

.meta {
  display: flex;
  gap: 24px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.pager-wrapper {
  display: flex;
  justify-content: flex-end;
}
</style>
