<script lang="ts" setup>
import type { FormRules } from "element-plus"
import type { CreateFeedbackRequestData } from "./apis/type"
import { useFeedbackForm } from "./composables/useFeedbackForm"

const emit = defineEmits<{
  /** 反馈提交成功，携带新反馈的 id */
  sent: [id: number]
}>()

/** 控制对话框显隐 */
const modelValue = defineModel<boolean>({ required: true })

const formRef = useTemplateRef("formRef")

const formRules: FormRules<CreateFeedbackRequestData> = {
  categoryId: [{ required: true, trigger: "change", message: "请选择反馈分类" }],
  message: [{ required: true, trigger: "blur", message: "请输入反馈内容" }]
}

const { categories, isLoadingCategories, isSubmitting, formData, loadCategories, submit, resetFormData } = useFeedbackForm()

/** 打开时加载分类（已加载过则不再请求） */
function handleOpen() {
  if (categories.value.length === 0) loadCategories()
}

/** 关闭动画结束后重置表单 */
function handleClosed() {
  formRef.value?.resetFields()
  resetFormData()
}

function handleSubmit() {
  formRef.value?.validate((valid) => {
    if (!valid) return
    submit().then((id) => {
      if (id === undefined) return
      modelValue.value = false
      emit("sent", id)
    })
  })
}
</script>

<template>
  <el-dialog v-model="modelValue" title="意见反馈" width="500px" @open="handleOpen" @closed="handleClosed">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="auto">
      <el-form-item prop="categoryId" label="分类">
        <el-select v-model="formData.categoryId" :loading="isLoadingCategories" placeholder="请选择反馈分类">
          <el-option v-for="item in categories" :key="item.id" :label="item.name" :value="item.id" />
        </el-select>
      </el-form-item>
      <el-form-item prop="message" label="内容">
        <el-input v-model="formData.message" type="textarea" :rows="5" placeholder="请输入反馈内容" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="modelValue = false">
        取消
      </el-button>
      <el-button type="primary" :loading="isSubmitting" @click="handleSubmit">
        提交
      </el-button>
    </template>
  </el-dialog>
</template>
