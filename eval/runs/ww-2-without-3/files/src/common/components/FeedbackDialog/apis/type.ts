export interface FeedbackCategory {
  id: number
  name: string
}

export type FeedbackCategoriesResponseData = ApiResponseData<FeedbackCategory[]>

export interface CreateFeedbackRequestData {
  categoryId: number
  message: string
}

export type CreateFeedbackResponseData = ApiResponseData<{
  id: number
}>
