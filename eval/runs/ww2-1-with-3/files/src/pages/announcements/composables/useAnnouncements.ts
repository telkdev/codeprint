import type { AnnouncementData } from "@/pages/announcements/apis/type"
import { usePagination } from "@@/composables/usePagination"
import { getAnnouncementListApi } from "@/pages/announcements/apis"

/** 公告列表 Composable */
export function useAnnouncements() {
  const loading = ref<boolean>(false)

  const announcements = ref<AnnouncementData[]>([])

  const pinnedOnly = ref<boolean>(false)

  const { paginationData, resetCurrentPage, watchPagination } = usePagination({
    callback: loadAnnouncements
  })

  function loadAnnouncements() {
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

  // 切换 "仅看置顶" 时回到第一页并重新加载
  function handlePinnedChange() {
    resetCurrentPage()
  }

  watchPagination()

  return { loading, announcements, pinnedOnly, paginationData, handlePinnedChange }
}
