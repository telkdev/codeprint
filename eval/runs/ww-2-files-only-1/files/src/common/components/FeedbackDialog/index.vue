<script lang="ts" setup>
import type { FormRules } from "element-plus"
import type { CreateFeedbackRequestData, FeedbackCategory } from "./apis/type"
import { createFeedbackApi, getFeedbackCategoriesApi } from "./apis"

/** 表单数据，categoryId 未选择时为 undefined */
interface FormData {
  categoryId?: CreateFeedbackRequestData["categoryId"]
  message: CreateFeedbackRequestData["message"]
}

const emit = defineEmits<{
  /** 反馈提交成功，携带新建反馈的 id */
  success: [id: number]
}>()

/** 弹窗显隐，由父组件通过 v-model 控制 */
const visible = defineModel<boolean>({ required: true })

const formRef = useTemplateRef("formRef")

const formData = ref<FormData>({ categoryId: undefined, message: "" })

const formRules: FormRules<FormData> = {
  categoryId: [{ required: true, trigger: "change", message: "请选择反馈分类" }],
  message: [{ required: true, trigger: "blur", message: "请输入反馈内容" }]
}

// #region 反馈分类
const categories = ref<FeedbackCategory[]>([])

const categoriesLoading = ref<boolean>(false)

function getCategories() {
  categoriesLoading.value = true
  getFeedbackCategoriesApi().then(({ data }) => {
    categories.value = data
  }).catch(() => {
    categories.value = []
  }).finally(() => {
    categoriesLoading.value = false
  })
}

// 首次打开（或上次加载失败后再次打开）时加载分类
watch(visible, (value) => {
  if (value && categories.value.length === 0 && !categoriesLoading.value) getCategories()
}, { immediate: true })
// #endregion

// #region 提交
const submitting = ref<boolean>(false)

function handleSubmit() {
  formRef.value?.validate((valid) => {
    if (!valid) return
    const { categoryId, message } = formData.value
    // 校验通过后 categoryId 必然存在，此处仅用于类型收窄
    if (categoryId === undefined) return
    submitting.value = true
    createFeedbackApi({ categoryId, message }).then(({ data }) => {
      ElMessage.success("反馈提交成功")
      visible.value = false
      emit("success", data.id)
    }).finally(() => {
      submitting.value = false
    })
  })
}

/** 弹窗关闭后重置表单 */
function resetForm() {
  formRef.value?.resetFields()
}
// #endregion
</script>

<template>
  <el-dialog v-model="visible" title="意见反馈" width="500px" @closed="resetForm">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="auto" label-position="left">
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
