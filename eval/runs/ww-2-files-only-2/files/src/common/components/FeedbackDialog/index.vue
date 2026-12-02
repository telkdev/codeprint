<script lang="ts" setup>
import type { FormRules } from "element-plus"
import type { CreateFeedbackRequestData, FeedbackCategory } from "./apis/type"
import { cloneDeep } from "lodash-es"
import { createFeedbackApi, getFeedbackCategoriesApi } from "./apis"

const emit = defineEmits<{
  /** 反馈提交成功，携带新反馈的 id */
  sent: [id: number]
}>()

/** 弹窗显隐，由父组件通过 v-model 控制 */
const visible = defineModel<boolean>({ required: true })

const DEFAULT_FORM_DATA: CreateFeedbackRequestData = {
  categoryId: undefined,
  message: ""
}

const formRef = useTemplateRef("formRef")

const formData = ref<CreateFeedbackRequestData>(cloneDeep(DEFAULT_FORM_DATA))

const formRules: FormRules<CreateFeedbackRequestData> = {
  categoryId: [{ required: true, trigger: "change", message: "请选择反馈分类" }],
  message: [{ required: true, trigger: "blur", message: "请输入反馈内容" }]
}

const submitting = ref<boolean>(false)

// #region 反馈分类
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

// 每次打开弹窗时加载分类
watch(visible, (value) => {
  value && getCategories()
}, { immediate: true })
// #endregion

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
  formRef.value?.clearValidate()
  formData.value = cloneDeep(DEFAULT_FORM_DATA)
}
</script>

<template>
  <el-dialog v-model="visible" title="意见反馈" width="30%" @closed="resetForm">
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
