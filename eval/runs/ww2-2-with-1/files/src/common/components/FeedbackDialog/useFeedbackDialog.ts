import type { FormInstance, FormRules } from "element-plus"
import type { Ref } from "vue"
import type { CreateFeedbackRequestData, FeedbackCategory } from "./apis/type"
import { cloneDeep } from "lodash-es"
import { createFeedbackApi, getFeedbackCategoriesApi } from "./apis"

const DEFAULT_FORM_DATA: CreateFeedbackRequestData = {
  categoryId: undefined,
  message: ""
}

const formRules: FormRules<CreateFeedbackRequestData> = {
  categoryId: [{ required: true, trigger: "change", message: "请选择分类" }],
  message: [{ required: true, trigger: "blur", message: "请输入反馈内容" }]
}

/** 反馈对话框 Composable */
export function useFeedbackDialog(
  visible: Ref<boolean>,
  formRef: Readonly<Ref<FormInstance | null>>,
  onSent: (id: number) => void
) {
  const loading = ref<boolean>(false)

  const categoriesLoading = ref<boolean>(false)

  const categories = ref<FeedbackCategory[]>([])

  const formData = ref<CreateFeedbackRequestData>(cloneDeep(DEFAULT_FORM_DATA))

  // 每次打开对话框时加载分类
  const loadCategories = () => {
    categoriesLoading.value = true
    getFeedbackCategoriesApi().then((res) => {
      categories.value = res.data
    }).finally(() => {
      categoriesLoading.value = false
    })
  }

  watch(visible, (value) => {
    value && loadCategories()
  }, { immediate: true })

  const handleSubmit = () => {
    formRef.value?.validate((valid) => {
      if (!valid) return
      loading.value = true
      createFeedbackApi(formData.value).then((res) => {
        ElMessage.success("反馈已提交")
        visible.value = false
        onSent(res.data.id)
      }).finally(() => {
        loading.value = false
      })
    })
  }

  const resetForm = () => {
    formRef.value?.clearValidate()
    formData.value = cloneDeep(DEFAULT_FORM_DATA)
  }

  return { loading, categoriesLoading, categories, formData, formRules, handleSubmit, resetForm }
}
