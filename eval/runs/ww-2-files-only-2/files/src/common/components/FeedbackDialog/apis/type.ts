export interface FeedbackCategory {
  id: number
  name: string
}

export interface CreateFeedbackRequestData {
  categoryId?: number
  message: string
}

export type FeedbackCategoriesResponseData = ApiResponseData<FeedbackCategory[]>

export type CreateFeedbackResponseData = ApiResponseData<{
  id: number
}>
