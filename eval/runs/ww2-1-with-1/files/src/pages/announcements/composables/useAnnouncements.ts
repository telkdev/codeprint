import type { Announcement } from "@/pages/announcements/apis/type"
import { usePagination } from "@@/composables/usePagination"
import { getAnnouncementListApi } from "@/pages/announcements/apis"

/** 公告列表 Composable */
export function useAnnouncements() {
  const loading = ref<boolean>(false)

  const announcements = ref<Announcement[]>([])

  const pinnedOnly = ref<boolean>(false)

  const { paginationData, resetCurrentPage, watchPagination } = usePagination({
    callback: getAnnouncements
  })

  function getAnnouncements() {
    loading.value = true
    getAnnouncementListApi({
      page: paginationData.currentPage,
      size: paginationData.pageSize,
      // 关闭开关时不传，表示查询全部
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

  // 切换 "仅置顶" 时回到第一页并重新加载
  watch(pinnedOnly, () => resetCurrentPage())

  // 监听分页参数的变化（含首次加载）
  watchPagination()

  return { loading, announcements, pinnedOnly, paginationData }
}
