import type { CreateFeedbackRequestData, FeedbackCategory } from "@@/components/FeedbackDialog/apis/type"
import { createFeedbackApi, getFeedbackCategoriesApi } from "@@/components/FeedbackDialog/apis"

/** 反馈表单 Composable */
export function useFeedbackForm() {
  const categories = ref<FeedbackCategory[]>([])

  const isLoadingCategories = ref<boolean>(false)

  const categoriesError = ref<Error | null>(null)

  const isSubmitting = ref<boolean>(false)

  const submitError = ref<Error | null>(null)

  const formData = ref<CreateFeedbackRequestData>({ categoryId: undefined, message: "" })

  // 加载反馈分类
  const loadCategories = () => {
    isLoadingCategories.value = true
    categoriesError.value = null
    return getFeedbackCategoriesApi().then((res) => {
      categories.value = res.data
    }).catch((error: Error) => {
      categoriesError.value = error
      ElMessage.error("反馈分类加载失败")
      console.error(error)
    }).finally(() => {
      isLoadingCategories.value = false
    })
  }

  // 提交反馈，成功时返回新反馈的 id
  const submit = () => {
    isSubmitting.value = true
    submitError.value = null
    return createFeedbackApi(formData.value).then((res) => {
      ElMessage.success("反馈已提交")
      return res.data.id
    }).catch((error: Error) => {
      submitError.value = error
      ElMessage.error("反馈提交失败")
      console.error(error)
      return undefined
    }).finally(() => {
      isSubmitting.value = false
    })
  }

  // 重置表单数据
  const resetFormData = () => {
    formData.value = { categoryId: undefined, message: "" }
  }

  return { categories, isLoadingCategories, categoriesError, isSubmitting, submitError, formData, loadCategories, submit, resetFormData }
}
