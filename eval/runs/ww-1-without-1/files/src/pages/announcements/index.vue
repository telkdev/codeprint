<script lang="ts" setup>
import type { AnnouncementData } from "./apis/type"
import { usePagination } from "@@/composables/usePagination"
import { formatDateTime } from "@@/utils/datetime"
import { getAnnouncementListApi } from "./apis"

defineOptions({
  // 命名当前组件
  name: "AnnouncementList"
})

const loading = ref<boolean>(false)

const announcementList = ref<AnnouncementData[]>([])

const pinnedOnly = ref<boolean>(false)

const { paginationData, resetCurrentPage, watchPagination } = usePagination({
  callback: getAnnouncementList
})

function getAnnouncementList() {
  loading.value = true
  getAnnouncementListApi({
    page: paginationData.currentPage,
    size: paginationData.pageSize,
    // 关闭开关时不传该参数，返回全部公告
    pinned: pinnedOnly.value || undefined
  }).then(({ data }) => {
    paginationData.total = data.total
    announcementList.value = data.list
  }).catch(() => {
    announcementList.value = []
  }).finally(() => {
    loading.value = false
  })
}

// 切换筛选条件后回到第一页重新加载
watch(pinnedOnly, resetCurrentPage)

// 监听分页参数的变化
watchPagination()
</script>

<template>
  <div class="app-container">
    <div class="toolbar-wrapper">
      <el-switch v-model="pinnedOnly" active-text="仅看置顶" :disabled="loading" />
    </div>
    <div v-loading="loading" class="list-wrapper">
      <el-card v-for="item in announcementList" :key="item.id" shadow="never">
        <div class="card-title">
          <el-tag v-if="item.pinned" type="danger" effect="plain" disable-transitions>
            置顶
          </el-tag>
          <span>{{ item.title }}</span>
        </div>
        <div class="card-meta">
          <span>{{ item.author }}</span>
          <span>{{ formatDateTime(item.publishedAt) }}</span>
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
  display: flex;
  justify-content: flex-end;
  margin-bottom: 20px;
}

.list-wrapper {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 120px;
  margin-bottom: 20px;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
}

.card-meta {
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
