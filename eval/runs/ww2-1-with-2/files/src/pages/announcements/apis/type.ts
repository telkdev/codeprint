export interface AnnouncementsRequestData {
  /** 当前页码 */
  page: number
  /** 每页条数 */
  size: number
  /** 查询参数：仅返回置顶公告 */
  pinned?: boolean
}

export interface Announcement {
  id: number
  title: string
  author: string
  publishedAt: string
  pinned: boolean
}

export type AnnouncementsResponseData = ApiResponseData<{
  list: Announcement[]
  total: number
}>
