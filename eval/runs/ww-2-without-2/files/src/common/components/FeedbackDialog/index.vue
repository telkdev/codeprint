<script lang="ts" setup>
import type { FormRules } from "element-plus"
import type { CreateFeedbackRequestData, FeedbackCategory } from "./apis/type"
import { createFeedbackApi, getFeedbackCategoriesApi } from "./apis"

const emit = defineEmits<{
  /** 反馈提交成功，携带新反馈的 id */
  sent: [id: number]
}>()

const visible = defineModel<boolean>({ required: true })

// #region 分类
const categories = ref<FeedbackCategory[]>([])

const categoriesLoading = ref<boolean>(false)

function getCategories() {
  categoriesLoading.value = true
  getFeedbackCategoriesApi().then(({ data }) => {
    categories.value = data
  }).finally(() => {
    categoriesLoading.value = false
  })
}

// 首次打开时加载（加载失败则下次打开时重试）
watch(visible, (value) => {
  if (value && categories.value.length === 0 && !categoriesLoading.value) getCategories()
}, { immediate: true })
// #endregion

// #region 表单
const formRef = useTemplateRef("formRef")

const formData = ref<CreateFeedbackRequestData>({
  categoryId: undefined,
  message: ""
})

const formRules: FormRules<CreateFeedbackRequestData> = {
  categoryId: [{ required: true, trigger: "change", message: "请选择分类" }],
  message: [{ required: true, whitespace: true, trigger: "blur", message: "请输入反馈内容" }]
}

const submitting = ref<boolean>(false)

function handleSubmit() {
  formRef.value?.validate((valid) => {
    if (!valid) return
    submitting.value = true
    createFeedbackApi(formData.value).then(({ data }) => {
      ElMessage.success("反馈已提交")
      visible.value = false
      emit("sent", data.id)
    }).finally(() => {
      submitting.value = false
    })
  })
}

function resetForm() {
  formRef.value?.resetFields()
}
// #endregion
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
        <el-input v-model="formData.message" type="textarea" :rows="5" placeholder="请输入" />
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
