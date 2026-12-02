import type { AnnouncementData } from "@/pages/announcements/apis/type"
import { usePagination } from "@@/composables/usePagination"
import { getAnnouncementListApi } from "@/pages/announcements/apis"

/** 公告列表 Composable */
export function useAnnouncements() {
  const isLoading = ref<boolean>(false)

  const error = ref<Error | null>(null)

  const announcements = ref<AnnouncementData[]>([])

  const pinnedOnly = ref<boolean>(false)

  const { paginationData, resetCurrentPage, watchPagination } = usePagination({
    callback: loadAnnouncements
  })

  function loadAnnouncements() {
    isLoading.value = true
    error.value = null
    getAnnouncementListApi({
      page: paginationData.currentPage,
      size: paginationData.pageSize,
      // 关闭时不传，返回全部公告
      pinned: pinnedOnly.value || undefined
    }).then(({ data }) => {
      announcements.value = data.list
      paginationData.total = data.total
    }).catch((err: Error) => {
      // 错误提示已由 axios 拦截器统一弹出
      error.value = err
      announcements.value = []
      console.error("加载公告失败", err)
    }).finally(() => {
      isLoading.value = false
    })
  }

  // 切换 "仅看置顶" 时回到第一页重新加载
  function handlePinnedChange() {
    resetCurrentPage()
  }

  watchPagination()

  return { isLoading, error, announcements, pinnedOnly, paginationData, handlePinnedChange }
}
