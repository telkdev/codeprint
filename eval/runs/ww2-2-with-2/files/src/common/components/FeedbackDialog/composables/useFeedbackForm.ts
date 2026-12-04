import type { FormInstance, FormRules } from "element-plus"
import type { Ref, ShallowRef } from "vue"
import type { FeedbackCategory } from "../apis/type"
import { createFeedbackApi, getFeedbackCategoriesApi } from "../apis"

interface FeedbackFormData {
  categoryId: number | undefined
  message: string
}

interface FeedbackFormProps {
  /** 表单实例 */
  formRef: Readonly<ShallowRef<FormInstance | null>>
  /** 对话框显隐 */
  visible: Ref<boolean>
  /** 提交成功后的回调，参数为新反馈的 id */
  onSent: (id: number) => void
}

/** 反馈表单 Composable */
export function useFeedbackForm(props: FeedbackFormProps) {
  const { formRef, visible, onSent } = props

  const formData = ref<FeedbackFormData>({ categoryId: undefined, message: "" })

  const formRules: FormRules<FeedbackFormData> = {
    categoryId: [{ required: true, trigger: "change", message: "请选择分类" }],
    message: [{ required: true, trigger: "blur", message: "请输入反馈内容" }]
  }

  const categories = ref<FeedbackCategory[]>([])

  const categoriesLoading = ref<boolean>(false)

  const loading = ref<boolean>(false)

  const loadCategories = () => {
    categoriesLoading.value = true
    getFeedbackCategoriesApi().then((res) => {
      categories.value = res.data
    }).finally(() => {
      categoriesLoading.value = false
    })
  }

  // 每次打开对话框时加载分类
  watch(visible, (value) => {
    value && loadCategories()
  }, { immediate: true })

  const handleSubmit = () => {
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

  // 对话框关闭动画结束后重置表单
  const resetForm = () => {
    formRef.value?.resetFields()
    formData.value = { categoryId: undefined, message: "" }
  }

  return { formData, formRules, categories, categoriesLoading, loading, handleSubmit, resetForm }
}
