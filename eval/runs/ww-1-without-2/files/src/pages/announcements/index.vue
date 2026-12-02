<script lang="ts" setup>
import type { Announcement } from "./apis/type"
import { usePagination } from "@@/composables/usePagination"
import { formatDateTime } from "@@/utils/datetime"
import { getAnnouncementListApi } from "./apis"

defineOptions({
  // 命名当前组件
  name: "Announcements"
})

const loading = ref<boolean>(false)

const pinnedOnly = ref<boolean>(false)

const announcements = ref<Announcement[]>([])

const { paginationData, resetCurrentPage, watchPagination } = usePagination({
  callback: getAnnouncements
})

function getAnnouncements() {
  loading.value = true
  getAnnouncementListApi({
    page: paginationData.currentPage,
    size: paginationData.pageSize,
    pinned: pinnedOnly.value || undefined
  }).then(({ data }) => {
    paginationData.total = data.total
    announcements.value = data.list
  }).catch(() => {
    announcements.value = []
  }).finally(() => {
    loading.value = false
  })
}

// 监听分页参数的变化
watchPagination()
</script>

<template>
  <div class="app-container">
    <div class="toolbar-wrapper">
      <el-switch v-model="pinnedOnly" active-text="仅看置顶" @change="resetCurrentPage" />
    </div>
    <div v-loading="loading" class="list-wrapper">
      <el-card v-for="item in announcements" :key="item.id" shadow="never" class="announcement-card">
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
      <el-empty v-if="!loading && announcements.length === 0" description="暂无公告" />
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
