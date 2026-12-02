import type * as Feedback from "./type"
import { request } from "@/http/axios"

/** 获取反馈分类列表 */
export function getFeedbackCategoriesApi() {
  return request<Feedback.FeedbackCategoriesResponseData>({
    url: "feedback/categories",
    method: "get"
  })
}

/** 提交反馈 */
export function createFeedbackApi(data: Feedback.CreateFeedbackRequestData) {
  return request<Feedback.CreateFeedbackResponseData>({
    url: "feedback",
    method: "post",
    data
  })
}
