<script lang="ts" setup>
import { useFeedbackForm } from "./composables/useFeedbackForm"

const emit = defineEmits<{
  /** 反馈提交成功，参数为新反馈的 id */
  sent: [id: number]
}>()

/** 控制对话框显隐 */
const modelValue = defineModel<boolean>({ required: true })

const formRef = useTemplateRef("formRef")

const { categories, isLoadingCategories, isSubmitting, formData, formRules, loadCategories, submit, resetForm } = useFeedbackForm()

/** 打开时加载分类（已加载过则不再请求） */
function handleOpen() {
  if (categories.value.length === 0) loadCategories()
}

/** 关闭动画结束后重置表单 */
function handleClosed() {
  formRef.value?.resetFields()
  resetForm()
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
  <el-dialog
    v-model="modelValue"
    title="意见反馈"
    width="500px"
    @open="handleOpen"
    @closed="handleClosed"
  >
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="auto">
      <el-form-item prop="categoryId" label="分类">
        <el-select v-model="formData.categoryId" :loading="isLoadingCategories" placeholder="请选择分类">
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
