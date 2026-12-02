<script lang="ts" setup>
import type { FormRules } from "element-plus"
import type { FeedbackCategory } from "./apis/type"
import { createFeedbackApi, getFeedbackCategoriesApi } from "./apis"

interface FormData {
  categoryId?: number
  message: string
}

const emit = defineEmits<{
  /** 反馈提交成功，携带新建反馈的 id */
  sent: [id: number]
}>()

/** 弹窗显隐，由父组件通过 v-model 控制 */
const visible = defineModel<boolean>({ required: true })

const formRef = useTemplateRef("formRef")

const formData = ref<FormData>({ categoryId: undefined, message: "" })

const formRules: FormRules<FormData> = {
  categoryId: [{ required: true, trigger: "change", message: "请选择反馈分类" }],
  message: [{ required: true, whitespace: true, trigger: "blur", message: "请输入反馈内容" }]
}

const categories = ref<FeedbackCategory[]>([])

const categoriesLoading = ref<boolean>(false)

const submitLoading = ref<boolean>(false)

/** 每次打开弹窗时加载分类，保证选项是最新的 */
function loadCategories() {
  categoriesLoading.value = true
  getFeedbackCategoriesApi().then(({ data }) => {
    categories.value = data
  }).finally(() => {
    categoriesLoading.value = false
  })
}

function handleSubmit() {
  formRef.value?.validate((valid) => {
    if (!valid) return
    submitLoading.value = true
    createFeedbackApi({
      categoryId: formData.value.categoryId!,
      message: formData.value.message
    }).then(({ data }) => {
      ElMessage.success("反馈已提交")
      visible.value = false
      emit("sent", data.id)
    }).finally(() => {
      submitLoading.value = false
    })
  })
}

/** 关闭后重置表单，下次打开为空白状态 */
function resetForm() {
  formRef.value?.resetFields()
}
</script>

<template>
  <el-dialog v-model="visible" title="意见反馈" width="500px" @open="loadCategories" @closed="resetForm">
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
      <el-button type="primary" :loading="submitLoading" @click="handleSubmit">
        提交
      </el-button>
    </template>
  </el-dialog>
</template>
