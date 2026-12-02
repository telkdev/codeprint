<script lang="ts" setup>
import type { FormRules } from "element-plus"
import type { FeedbackCategory } from "./apis/type"
import { createFeedbackApi, getFeedbackCategoriesApi } from "./apis"

interface FormData {
  categoryId: number | undefined
  message: string
}

const emit = defineEmits<{
  /** 反馈提交成功，参数为新反馈的 id */
  sent: [id: number]
}>()

/** 控制对话框显隐 */
const modelValue = defineModel<boolean>({ required: true })

const formRef = useTemplateRef("formRef")

const formData = ref<FormData>({ categoryId: undefined, message: "" })

const formRules: FormRules<FormData> = {
  categoryId: [{ required: true, trigger: "change", message: "请选择反馈分类" }],
  message: [{ required: true, whitespace: true, trigger: "blur", message: "请输入反馈内容" }]
}

const categories = ref<FeedbackCategory[]>([])

const categoriesLoading = ref<boolean>(false)

const submitLoading = ref<boolean>(false)

/** 每次打开时加载分类，保证数据最新且失败后可重试 */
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

function handleSubmit() {
  formRef.value?.validate((valid) => {
    if (!valid) return
    const { categoryId, message } = formData.value
    // 校验已保证 categoryId 有值，此处用于类型收窄
    if (categoryId === undefined) return
    submitLoading.value = true
    createFeedbackApi({ categoryId, message }).then(({ data }) => {
      ElMessage.success("反馈已提交")
      modelValue.value = false
      emit("sent", data.id)
    }).finally(() => {
      submitLoading.value = false
    })
  })
}

/** 关闭动画结束后重置表单 */
function resetForm() {
  formRef.value?.resetFields()
}
</script>

<template>
  <el-dialog
    v-model="modelValue"
    title="意见反馈"
    width="500px"
    append-to-body
    @open="getCategories"
    @closed="resetForm"
  >
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="auto">
      <el-form-item prop="categoryId" label="分类">
        <el-select v-model="formData.categoryId" :loading="categoriesLoading" placeholder="请选择">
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
      <el-button type="primary" :loading="submitLoading" @click="handleSubmit">
        提交
      </el-button>
    </template>
  </el-dialog>
</template>
