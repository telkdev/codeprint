<script lang="ts" setup>
import type { AnnouncementData } from "./apis/type"
import { usePagination } from "@@/composables/usePagination"
import { formatDateTime } from "@@/utils/datetime"
import { getAnnouncementsApi } from "./apis"

defineOptions({
  // 命名当前组件
  name: "Announcements"
})

const loading = ref<boolean>(false)

const announcements = ref<AnnouncementData[]>([])

const isPinnedOnly = ref<boolean>(false)

const { paginationData, resetCurrentPage, watchPagination } = usePagination({
  callback: getAnnouncements
})

function getAnnouncements() {
  loading.value = true
  getAnnouncementsApi({
    page: paginationData.currentPage,
    size: paginationData.pageSize,
    // 关闭开关时不传该参数，查询全部公告
    pinned: isPinnedOnly.value || undefined
  }).then(({ data }) => {
    paginationData.total = data.total
    announcements.value = data.list
  }).catch(() => {
    announcements.value = []
  }).finally(() => {
    loading.value = false
  })
}

// 切换筛选条件后回到第一页重新加载
watch(isPinnedOnly, resetCurrentPage)

// 监听分页参数的变化
watchPagination()
</script>

<template>
  <div class="app-container">
    <div class="toolbar">
      <el-switch v-model="isPinnedOnly" active-text="仅看置顶" />
    </div>
    <div v-loading="loading" class="announcement-list">
      <el-card v-for="item in announcements" :key="item.id" shadow="hover">
        <template #header>
          <div class="announcement-title">
            <el-tag v-if="item.pinned" type="danger" size="small">
              置顶
            </el-tag>
            <span>{{ item.title }}</span>
          </div>
        </template>
        <div class="announcement-meta">
          <span>作者：{{ item.author }}</span>
          <span>发布时间：{{ formatDateTime(item.publishedAt) }}</span>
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
.toolbar {
  margin-bottom: 20px;
}

.announcement-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 120px;
}

.announcement-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.announcement-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  color: var(--el-text-color-secondary);
  font-size: 14px;
}

.pager-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
