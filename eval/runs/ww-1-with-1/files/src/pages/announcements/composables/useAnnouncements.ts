import type { Announcement } from "@/pages/announcements/apis/type"
import { usePagination } from "@@/composables/usePagination"
import { getAnnouncementListApi } from "@/pages/announcements/apis"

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
    getAnnouncementListApi({
      page: paginationData.currentPage,
      size: paginationData.pageSize,
      // 关闭时不传，返回全部公告
      pinned: pinnedOnly.value || undefined
    }).then(({ data }) => {
      paginationData.total = data.total
      announcements.value = data.list
    }).catch((err: Error) => {
      // 错误提示已由 axios 响应拦截器统一弹出
      error.value = err
      announcements.value = []
      paginationData.total = 0
    }).finally(() => {
      isLoading.value = false
    })
  }

  // 切换 "只看置顶" 后回到第一页重新加载
  function handlePinnedChange() {
    resetCurrentPage()
  }

  watchPagination()

  return { isLoading, error, announcements, pinnedOnly, paginationData, loadAnnouncements, handlePinnedChange }
}
