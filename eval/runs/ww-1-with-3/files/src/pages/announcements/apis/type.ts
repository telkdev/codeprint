export interface AnnouncementsRequestData {
  /** 当前页码 */
  page: number
  /** 每页条数 */
  size: number
  /** 仅查询置顶公告 */
  pinned?: boolean
}

export interface Announcement {
  id: number
  title: string
  author: string
  /** 发布时间 */
  publishedAt: string
  /** 是否置顶 */
  pinned: boolean
}

export type AnnouncementsResponseData = ApiResponseData<{
  list: Announcement[]
  total: number
}>
