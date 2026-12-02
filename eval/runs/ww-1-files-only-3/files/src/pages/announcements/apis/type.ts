export interface AnnouncementsRequestData {
  /** 当前页码 */
  page: number
  /** 每页条数 */
  size: number
  /** 查询参数：仅置顶（不传则返回全部） */
  pinned?: boolean
}

export interface AnnouncementData {
  id: number
  title: string
  author: string
  /** 发布时间 */
  publishedAt: string
  /** 是否置顶 */
  pinned: boolean
}

export type AnnouncementsResponseData = ApiResponseData<{
  list: AnnouncementData[]
  total: number
}>
