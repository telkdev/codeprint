<script lang="ts" setup>
import type { FormRules } from "element-plus"
import type { FeedbackCategory } from "./apis/type"
import { createFeedbackApi, getFeedbackCategoriesApi } from "./apis"

interface FormData {
  categoryId: number | undefined
  message: string
}

const emit = defineEmits<{
  /** 反馈提交成功，携带新反馈的 id */
  success: [id: number]
}>()

/** 弹窗显隐，由父组件通过 v-model 控制 */
const visible = defineModel<boolean>({ required: true })

/** 表单元素的引用 */
const formRef = useTemplateRef("formRef")

/** 反馈分类 */
const categories = ref<FeedbackCategory[]>([])

/** 分类加载中 */
const categoriesLoading = ref(false)

/** 提交中 */
const submitting = ref(false)

/** 表单数据 */
const formData = ref<FormData>({
  categoryId: undefined,
  message: ""
})

/** 表单校验规则 */
const formRules: FormRules = {
  categoryId: [{ required: true, message: "请选择反馈分类", trigger: "change" }],
  message: [{ required: true, message: "请输入反馈内容", trigger: "blur" }]
}

/** 获取反馈分类 */
function loadCategories() {
  categoriesLoading.value = true
  getFeedbackCategoriesApi().then(({ data }) => {
    categories.value = data
  }).catch(() => {
    categories.value = []
  }).finally(() => {
    categoriesLoading.value = false
  })
}

/** 提交反馈 */
function handleSubmit() {
  formRef.value?.validate((valid) => {
    if (!valid) return
    const { categoryId, message } = formData.value
    if (categoryId === undefined) return
    submitting.value = true
    createFeedbackApi({ categoryId, message }).then(({ data }) => {
      ElMessage.success("反馈提交成功")
      visible.value = false
      emit("success", data.id)
    }).catch(() => {}).finally(() => {
      submitting.value = false
    })
  })
}

/** 弹窗关闭后重置表单 */
function resetForm() {
  formRef.value?.resetFields()
}

// 每次打开时拉取最新分类
watch(visible, (value) => {
  if (value) loadCategories()
}, { immediate: true })
</script>

<template>
  <el-dialog v-model="visible" title="意见反馈" width="500px" @closed="resetForm">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="auto">
      <el-form-item prop="categoryId" label="分类">
        <el-select v-model="formData.categoryId" :loading="categoriesLoading" placeholder="请选择">
          <el-option v-for="item in categories" :key="item.id" :label="item.name" :value="item.id" />
        </el-select>
      </el-form-item>
      <el-form-item prop="message" label="内容">
        <el-input v-model.trim="formData.message" type="textarea" :rows="5" placeholder="请输入" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">
        取消
      </el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">
        提交
      </el-button>
    </template>
  </el-dialog>
</template>
