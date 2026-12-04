<script lang="ts" setup>
import { useFeedbackForm } from "./composables/useFeedbackForm"

const emit = defineEmits<{
  /** 反馈提交成功，携带新反馈的 id */
  sent: [id: number]
}>()

/** 控制对话框显隐 */
const visible = defineModel<boolean>({ required: true })

const formRef = useTemplateRef("formRef")

const { loading, categoryLoading, categories, formData, formRules, handleSubmit, resetForm } = useFeedbackForm({
  visible,
  formRef,
  onSent: id => emit("sent", id)
})
</script>

<template>
  <el-dialog v-model="visible" title="意见反馈" width="500px" @closed="resetForm">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="auto">
      <el-form-item prop="categoryId" label="分类">
        <el-select v-model="formData.categoryId" :loading="categoryLoading" placeholder="请选择">
          <el-option v-for="item in categories" :key="item.id" :label="item.name" :value="item.id" />
        </el-select>
      </el-form-item>
      <el-form-item prop="message" label="内容">
        <el-input v-model="formData.message" type="textarea" :rows="4" placeholder="请输入反馈内容" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">
        取消
      </el-button>
      <el-button type="primary" :loading="loading" @click="handleSubmit">
        提交
      </el-button>
    </template>
  </el-dialog>
</template>
