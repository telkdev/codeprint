export interface FeedbackCategory {
  id: number
  name: string
}

export interface CreateFeedbackRequestData {
  categoryId: number | undefined
  message: string
}

export type FeedbackCategoriesResponseData = ApiResponseData<FeedbackCategory[]>

export type CreateFeedbackResponseData = ApiResponseData<{ id: number }>
