import type * as Announcements from "./type"
import { request } from "@/http/axios"

/** 分页查询公告列表 */
export function getAnnouncementListApi(params: Announcements.AnnouncementListRequestData) {
  return request<Announcements.AnnouncementListResponseData>({
    url: "announcements",
    method: "get",
    params
  })
}
