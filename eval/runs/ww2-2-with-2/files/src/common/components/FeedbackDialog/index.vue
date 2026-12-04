<script lang="ts" setup>
import { useFeedbackForm } from "./composables/useFeedbackForm"

const emit = defineEmits<{
  /** 反馈提交成功，参数为新反馈的 id */
  sent: [id: number]
}>()

/** 控制对话框显隐 */
const modelValue = defineModel<boolean>({ required: true })

const formRef = useTemplateRef("formRef")

const { formData, formRules, categories, categoriesLoading, loading, handleSubmit, resetForm } = useFeedbackForm({
  formRef,
  visible: modelValue,
  onSent: id => emit("sent", id)
})
</script>

<template>
  <el-dialog v-model="modelValue" title="意见反馈" width="500px" @closed="resetForm">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="80px" label-position="left">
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
      <el-button @click="modelValue = false">
        取消
      </el-button>
      <el-button type="primary" :loading="loading" @click="handleSubmit">
        提交
      </el-button>
    </template>
  </el-dialog>
</template>
