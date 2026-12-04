import type { Announcement } from "@/pages/announcements/apis/type"
import { usePagination } from "@@/composables/usePagination"
import { getAnnouncementsApi } from "@/pages/announcements/apis"

/** 公告列表 Composable */
export function useAnnouncements() {
  const loading = ref<boolean>(false)

  const announcements = ref<Announcement[]>([])

  const pinnedOnly = ref<boolean>(false)

  const { paginationData, resetCurrentPage, watchPagination } = usePagination({
    callback: loadAnnouncements
  })

  function loadAnnouncements() {
    loading.value = true
    getAnnouncementsApi({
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

  // 切换 "仅看置顶" 后回到第一页重新加载
  watch(pinnedOnly, () => {
    resetCurrentPage()
  })

  watchPagination()

  return { loading, announcements, pinnedOnly, paginationData }
}
