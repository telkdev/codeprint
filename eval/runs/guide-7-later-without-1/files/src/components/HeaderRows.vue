<!-- Licensed to the Apache Software Foundation (ASF) under one or more
contributor license agreements.  See the NOTICE file distributed with
this work for additional information regarding copyright ownership.
The ASF licenses this file to You under the Apache License, Version 2.0
(the "License"); you may not use this file except in compliance with
the License.  You may obtain a copy of the License at

  http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License. -->
<template>
  <div class="header-rows">
    <div v-for="(row, index) in modelValue" :key="index" class="flex-h header-row">
      <el-input
        :model-value="row.name"
        class="header-name"
        size="small"
        :placeholder="namePlaceholder"
        @update:model-value="updateRow(index, 'name', $event)"
      />
      <el-input
        :model-value="row.value"
        class="header-value ml-5"
        size="small"
        :placeholder="valuePlaceholder"
        @update:model-value="updateRow(index, 'value', $event)"
      />
      <el-button class="remove-row ml-5" size="small" @click="removeRow(index)">
        {{ removeText }}
      </el-button>
    </div>
    <el-button class="add-row" size="small" @click="addRow"> + {{ addText }} </el-button>
  </div>
</template>
<script lang="ts" setup>
  import type { PropType } from "vue";
  import type { HeaderRow } from "@/types/settings";

  /*global defineProps, defineEmits*/
  const props = defineProps({
    modelValue: { type: Array as PropType<HeaderRow[]>, default: () => [] },
    namePlaceholder: { type: String, default: "Name" },
    valuePlaceholder: { type: String, default: "Value" },
    addText: { type: String, default: "Add" },
    removeText: { type: String, default: "Remove" },
  });
  const emit = defineEmits<{ (e: "update:modelValue", rows: HeaderRow[]): void }>();

  // Always emit a new array so the parent's list is never mutated in place.
  function updateRow(index: number, key: keyof HeaderRow, value: string) {
    emit(
      "update:modelValue",
      props.modelValue.map((row: HeaderRow, i: number) => (i === index ? { ...row, [key]: value } : row)),
    );
  }
  function addRow() {
    emit("update:modelValue", [...props.modelValue, { name: "", value: "" }]);
  }
  function removeRow(index: number) {
    emit(
      "update:modelValue",
      props.modelValue.filter((_: HeaderRow, i: number) => i !== index),
    );
  }
</script>
<style lang="scss" scoped>
  .header-row {
    align-items: center;
    margin-bottom: 8px;
  }

  .header-name {
    width: 180px;
  }

  .header-value {
    width: 260px;
  }
</style>
