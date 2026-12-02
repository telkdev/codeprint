import type { FeedbackCategory } from "@@/components/FeedbackDialog/apis/type"
import type { FormRules } from "element-plus"
import { createFeedbackApi, getFeedbackCategoriesApi } from "@@/components/FeedbackDialog/apis"

interface FeedbackFormData {
  categoryId: number | undefined
  message: string
}

/** 反馈表单 Composable：分类加载、表单数据、提交 */
export function useFeedbackForm() {
  const categories = ref<FeedbackCategory[]>([])

  const isLoadingCategories = ref<boolean>(false)

  const isSubmitting = ref<boolean>(false)

  const error = ref<unknown>(null)

  const formData = ref<FeedbackFormData>({ categoryId: undefined, message: "" })

  const formRules: FormRules<FeedbackFormData> = {
    categoryId: [{ required: true, trigger: "change", message: "请选择反馈分类" }],
    message: [{ required: true, whitespace: true, trigger: "blur", message: "请输入反馈内容" }]
  }

  /** 加载反馈分类（错误提示由 axios 拦截器统一弹出） */
  const loadCategories = () => {
    isLoadingCategories.value = true
    error.value = null
    getFeedbackCategoriesApi().then((res) => {
      categories.value = res.data
    }).catch((err) => {
      error.value = err
      console.error("加载反馈分类失败", err)
    }).finally(() => {
      isLoadingCategories.value = false
    })
  }

  /** 提交反馈，成功时返回新反馈的 id，失败时返回 undefined（错误提示由 axios 拦截器统一弹出） */
  const submit = () => {
    isSubmitting.value = true
    error.value = null
    return createFeedbackApi({
      categoryId: formData.value.categoryId as number,
      message: formData.value.message.trim()
    }).then(res => res.data.id).catch((err) => {
      error.value = err
      console.error("提交反馈失败", err)
      return undefined
    }).finally(() => {
      isSubmitting.value = false
    })
  }

  /** 重置表单数据 */
  const resetForm = () => {
    formData.value = { categoryId: undefined, message: "" }
  }

  return { categories, isLoadingCategories, isSubmitting, error, formData, formRules, loadCategories, submit, resetForm }
}
