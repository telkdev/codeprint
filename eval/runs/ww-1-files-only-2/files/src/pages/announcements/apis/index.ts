import type * as Announcements from "./type"
import { request } from "@/http/axios"

/** 分页查询公告列表 */
export function getAnnouncementsApi(params: Announcements.AnnouncementsRequestData) {
  return request<Announcements.AnnouncementsResponseData>({
    url: "announcements",
    method: "get",
    params
  })
}
