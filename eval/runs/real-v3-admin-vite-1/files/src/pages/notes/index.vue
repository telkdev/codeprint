<script lang="ts" setup>
import type { FormRules } from "element-plus"
import type { CreateNoteRequestData, NoteData } from "./apis/type"
import { usePagination } from "@@/composables/usePagination"
import { CirclePlus, RefreshRight } from "@element-plus/icons-vue"
import { cloneDeep } from "lodash-es"
import { createNoteDataApi, deleteNoteDataApi, getNoteDataApi } from "./apis"

defineOptions({
  // 命名当前组件
  name: "Notes"
})

const loading = ref<boolean>(false)

const { paginationData, watchPagination } = usePagination({
  callback: getTableData
})

// #region 增
const DEFAULT_FORM_DATA: CreateNoteRequestData = {
  title: "",
  content: ""
}

const dialogVisible = ref<boolean>(false)

const formRef = useTemplateRef("formRef")

const formData = reactive<CreateNoteRequestData>(cloneDeep(DEFAULT_FORM_DATA))

const formRules: FormRules<CreateNoteRequestData> = {
  title: [{ required: true, trigger: "blur", message: "请输入标题" }],
  content: [{ required: true, trigger: "blur", message: "请输入内容" }]
}

async function handleCreate() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) {
    ElMessage.error("表单校验不通过")
    return
  }
  loading.value = true
  try {
    await createNoteDataApi(formData)
    ElMessage.success("操作成功")
    dialogVisible.value = false
  } finally {
    loading.value = false
    getTableData()
  }
}

function resetForm() {
  formRef.value?.clearValidate()
  Object.assign(formData, cloneDeep(DEFAULT_FORM_DATA))
}
// #endregion

// #region 删
async function handleDelete(row: NoteData) {
  try {
    await ElMessageBox.confirm(`正在删除笔记：${row.title}，确认删除？`, "提示", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    })
  } catch {
    // 用户取消删除
    return
  }
  loading.value = true
  try {
    await deleteNoteDataApi(row.id)
    ElMessage.success("删除成功")
  } finally {
    loading.value = false
    getTableData()
  }
}
// #endregion

// #region 查
const tableData = ref<NoteData[]>([])

async function getTableData() {
  loading.value = true
  try {
    const { data } = await getNoteDataApi({
      currentPage: paginationData.currentPage,
      size: paginationData.pageSize
    })
    paginationData.total = data.total
    tableData.value = data.list
  } catch {
    tableData.value = []
  } finally {
    loading.value = false
  }
}
// #endregion

// 监听分页参数的变化
watchPagination()
</script>

<template>
  <div class="app-container">
    <el-card v-loading="loading" shadow="never">
      <div class="toolbar-wrapper">
        <div>
          <el-button type="primary" :icon="CirclePlus" @click="dialogVisible = true">
            新增笔记
          </el-button>
        </div>
        <div>
          <el-tooltip content="刷新当前页">
            <el-button type="primary" :icon="RefreshRight" circle @click="getTableData" />
          </el-tooltip>
        </div>
      </div>
      <div class="table-wrapper">
        <el-table :data="tableData">
          <el-table-column prop="title" label="标题" align="center" />
          <el-table-column prop="content" label="内容" align="center" show-overflow-tooltip />
          <el-table-column prop="createTime" label="创建时间" align="center" />
          <el-table-column fixed="right" label="操作" width="100" align="center">
            <template #default="scope">
              <el-button type="danger" text bg size="small" @click="handleDelete(scope.row as NoteData)">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div class="pager-wrapper">
        <el-pagination
          v-model:current-page="paginationData.currentPage"
          v-model:page-size="paginationData.pageSize"
          :page-sizes="paginationData.pageSizes"
          :total="paginationData.total"
          :layout="paginationData.layout"
          background
        />
      </div>
    </el-card>
    <!-- 新增 -->
    <el-dialog
      v-model="dialogVisible"
      title="新增笔记"
      width="30%"
      @closed="resetForm"
    >
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="auto">
        <el-form-item prop="title" label="标题">
          <el-input v-model="formData.title" placeholder="请输入" />
        </el-form-item>
        <el-form-item prop="content" label="内容">
          <el-input v-model="formData.content" type="textarea" :rows="4" placeholder="请输入" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">
          取消
        </el-button>
        <el-button type="primary" :loading="loading" @click="handleCreate">
          确认
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
.toolbar-wrapper {
  display: flex;
  justify-content: space-between;
  margin-bottom: 20px;
}

.table-wrapper {
  margin-bottom: 20px;
}

.pager-wrapper {
  display: flex;
  justify-content: flex-end;
}
</style>
