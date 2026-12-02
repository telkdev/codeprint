import type { Announcement } from "@/pages/announcements/apis/type"
import { usePagination } from "@@/composables/usePagination"
import { getAnnouncementsApi } from "@/pages/announcements/apis"

/** 公告列表 Composable */
export function useAnnouncements() {
  const isLoading = ref<boolean>(false)

  const error = ref<Error | null>(null)

  const announcements = ref<Announcement[]>([])

  const pinnedOnly = ref<boolean>(false)

  const { paginationData, resetCurrentPage, watchPagination } = usePagination({
    callback: loadAnnouncements
  })

  function loadAnnouncements() {
    isLoading.value = true
    error.value = null
    getAnnouncementsApi({
      page: paginationData.currentPage,
      size: paginationData.pageSize,
      // 关闭时不传，表示查询全部
      pinned: pinnedOnly.value || undefined
    }).then(({ data }) => {
      announcements.value = data.list
      paginationData.total = data.total
    }).catch((err) => {
      // 错误提示已由 axios 拦截器统一弹出
      error.value = err instanceof Error ? err : new Error(err?.message || "加载公告失败")
      announcements.value = []
      console.error("加载公告失败", err)
    }).finally(() => {
      isLoading.value = false
    })
  }

  // 切换 "仅看置顶" 时回到第一页并重新加载
  const handlePinnedChange = () => {
    resetCurrentPage()
  }

  watchPagination()

  return { isLoading, error, announcements, pinnedOnly, paginationData, handlePinnedChange }
}
