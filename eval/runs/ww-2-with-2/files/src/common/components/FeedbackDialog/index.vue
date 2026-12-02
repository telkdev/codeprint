<script lang="ts" setup>
import { useFeedbackDialog } from "./useFeedbackDialog"

const emit = defineEmits<{
  sent: [id: number]
}>()

/** 控制弹窗显隐 */
const visible = defineModel<boolean>({ required: true })

const formRef = useTemplateRef("formRef")

const {
  categories,
  isLoadingCategories,
  isSubmitting,
  formData,
  formRules,
  handleSubmit,
  handleCancel,
  handleClosed
} = useFeedbackDialog({
  visible,
  formRef,
  onSent: id => emit("sent", id)
})
</script>

<template>
  <el-dialog v-model="visible" title="意见反馈" width="500px" @closed="handleClosed">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-position="top">
      <el-form-item prop="categoryId" label="反馈分类">
        <el-select v-model="formData.categoryId" :loading="isLoadingCategories" placeholder="请选择">
          <el-option v-for="item in categories" :key="item.id" :label="item.name" :value="item.id" />
        </el-select>
      </el-form-item>
      <el-form-item prop="message" label="反馈内容">
        <el-input v-model="formData.message" type="textarea" :rows="5" placeholder="请输入" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="handleCancel">
        取消
      </el-button>
      <el-button type="primary" :loading="isSubmitting" @click="handleSubmit">
        提交
      </el-button>
    </template>
  </el-dialog>
</template>
