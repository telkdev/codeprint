import type { CreateFeedbackRequestData, FeedbackCategory } from "@@/apis/feedback/type"
import type { FormInstance, FormRules } from "element-plus"
import type { Ref, ShallowRef } from "vue"
import { createFeedbackApi, getFeedbackCategoriesApi } from "@@/apis/feedback"

interface FeedbackFormData {
  categoryId: number | undefined
  message: string
}

interface UseFeedbackDialogProps {
  visible: Ref<boolean>
  formRef: Readonly<ShallowRef<FormInstance | null>>
  onSent: (id: number) => void
}

/** 反馈弹窗 Composable */
export function useFeedbackDialog(props: UseFeedbackDialogProps) {
  const { visible, formRef, onSent } = props

  const categories = ref<FeedbackCategory[]>([])

  const isLoadingCategories = ref<boolean>(false)

  const categoriesError = ref<unknown>(null)

  const isSubmitting = ref<boolean>(false)

  const submitError = ref<unknown>(null)

  const formData = ref<FeedbackFormData>({ categoryId: undefined, message: "" })

  const formRules: FormRules<FeedbackFormData> = {
    categoryId: [{ required: true, trigger: "change", message: "请选择反馈分类" }],
    message: [{ required: true, whitespace: true, trigger: "blur", message: "请输入反馈内容" }]
  }

  /** 加载反馈分类 */
  function loadCategories() {
    isLoadingCategories.value = true
    categoriesError.value = null
    getFeedbackCategoriesApi().then((res) => {
      categories.value = res.data
    }).catch((error) => {
      categoriesError.value = error
      ElMessage.error("反馈分类加载失败")
      console.error(error)
    }).finally(() => {
      isLoadingCategories.value = false
    })
  }

  /** 提交反馈 */
  function handleSubmit() {
    formRef.value?.validate((valid) => {
      if (!valid) return
      isSubmitting.value = true
      submitError.value = null
      const data: CreateFeedbackRequestData = {
        categoryId: formData.value.categoryId!,
        message: formData.value.message.trim()
      }
      createFeedbackApi(data).then((res) => {
        ElMessage.success("反馈已提交")
        visible.value = false
        onSent(res.data.id)
      }).catch((error) => {
        submitError.value = error
        ElMessage.error("反馈提交失败")
        console.error(error)
      }).finally(() => {
        isSubmitting.value = false
      })
    })
  }

  /** 关闭弹窗 */
  function handleCancel() {
    visible.value = false
  }

  /** 弹窗关闭动画结束后重置表单 */
  function handleClosed() {
    formRef.value?.resetFields()
    submitError.value = null
  }

  // 每次打开时加载分类
  watch(visible, (value) => {
    if (value) loadCategories()
  }, { immediate: true })

  return {
    categories,
    isLoadingCategories,
    categoriesError,
    isSubmitting,
    submitError,
    formData,
    formRules,
    handleSubmit,
    handleCancel,
    handleClosed
  }
}
