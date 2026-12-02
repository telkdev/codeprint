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

const pinnedOnly = ref<boolean>(false)

const { paginationData, resetCurrentPage, watchPagination } = usePagination({
  callback: getAnnouncements
})

function getAnnouncements() {
  loading.value = true
  getAnnouncementsApi({
    page: paginationData.currentPage,
    size: paginationData.pageSize,
    // 关闭开关时不传，返回全部公告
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

// 切换「仅置顶」后回到第一页重新加载
watch(pinnedOnly, resetCurrentPage)

// 监听分页参数的变化
watchPagination()
</script>

<template>
  <div class="app-container">
    <el-card v-loading="loading" shadow="never">
      <div class="toolbar-wrapper">
        <el-switch v-model="pinnedOnly" active-text="仅看置顶" />
      </div>
      <div class="list-wrapper">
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
    </el-card>
  </div>
</template>

<style lang="scss" scoped>
.toolbar-wrapper {
  margin-bottom: 20px;
}

.list-wrapper {
  min-height: 100px;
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
