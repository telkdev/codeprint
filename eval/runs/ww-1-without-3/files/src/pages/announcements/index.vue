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

const announcementList = ref<Announcement[]>([])

/** 是否只显示置顶公告 */
const isPinnedOnly = ref<boolean>(false)

const { paginationData, resetCurrentPage, watchPagination } = usePagination({
  callback: getAnnouncementList
})

function getAnnouncementList() {
  loading.value = true
  getAnnouncementListApi({
    page: paginationData.currentPage,
    size: paginationData.pageSize,
    // 关闭开关时不传该参数，表示查询全部
    pinned: isPinnedOnly.value || undefined
  }).then(({ data }) => {
    paginationData.total = data.total
    announcementList.value = data.list
  }).catch(() => {
    announcementList.value = []
  }).finally(() => {
    loading.value = false
  })
}

// 切换开关后回到第一页重新加载
function handlePinnedOnlyChange() {
  resetCurrentPage()
}

// 监听分页参数的变化
watchPagination()
</script>

<template>
  <div class="app-container">
    <el-card shadow="never" class="toolbar-wrapper">
      <el-switch
        v-model="isPinnedOnly"
        active-text="只看置顶"
        :disabled="loading"
        @change="handlePinnedOnlyChange"
      />
    </el-card>
    <div v-loading="loading" class="list-wrapper">
      <el-card v-for="item in announcementList" :key="item.id" shadow="hover" class="announcement-card">
        <template #header>
          <div class="card-header">
            <el-tag v-if="item.pinned" type="danger" size="small">
              置顶
            </el-tag>
            <span class="title">{{ item.title }}</span>
          </div>
        </template>
        <div class="card-meta">
          <span>作者：{{ item.author }}</span>
          <span>发布时间：{{ formatDateTime(item.publishedAt) }}</span>
        </div>
      </el-card>
      <el-empty v-if="!loading && announcementList.length === 0" description="暂无公告" />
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

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  .title {
    font-weight: bold;
  }
}

.card-meta {
  display: flex;
  gap: 24px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.pager-wrapper {
  display: flex;
  justify-content: flex-end;
}
</style>
