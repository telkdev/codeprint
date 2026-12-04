import type { FeedbackCategory } from "@@/components/FeedbackDialog/apis/type"
import type { FormInstance, FormRules } from "element-plus"
import type { Ref } from "vue"
import { createFeedbackApi, getFeedbackCategoriesApi } from "@@/components/FeedbackDialog/apis"

interface FeedbackFormData {
  categoryId: number | undefined
  message: string
}

interface UseFeedbackFormOptions {
  visible: Ref<boolean>
  formRef: Readonly<Ref<FormInstance | null | undefined>>
  onSent: (id: number) => void
}

/** 反馈表单：加载分类、校验、提交 */
export function useFeedbackForm({ visible, formRef, onSent }: UseFeedbackFormOptions) {
  const loading = ref<boolean>(false)

  const categoryLoading = ref<boolean>(false)

  const categories = ref<FeedbackCategory[]>([])

  const formData = ref<FeedbackFormData>({ categoryId: undefined, message: "" })

  const formRules: FormRules<FeedbackFormData> = {
    categoryId: [{ required: true, trigger: "change", message: "请选择反馈分类" }],
    message: [{ required: true, trigger: "blur", message: "请输入反馈内容" }]
  }

  function loadCategories() {
    categoryLoading.value = true
    getFeedbackCategoriesApi().then((res) => {
      categories.value = res.data
    }).finally(() => {
      categoryLoading.value = false
    })
  }

  // 首次打开时加载分类
  watch(visible, (value) => {
    if (value && categories.value.length === 0) loadCategories()
  }, { immediate: true })

  function handleSubmit() {
    formRef.value?.validate((valid) => {
      if (!valid) return
      loading.value = true
      createFeedbackApi({
        categoryId: formData.value.categoryId!,
        message: formData.value.message
      }).then((res) => {
        ElMessage.success("反馈已提交")
        visible.value = false
        onSent(res.data.id)
      }).finally(() => {
        loading.value = false
      })
    })
  }

  /** 对话框关闭后重置表单 */
  function resetForm() {
    formRef.value?.resetFields()
  }

  return { loading, categoryLoading, categories, formData, formRules, handleSubmit, resetForm }
}
