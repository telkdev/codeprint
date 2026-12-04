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
    <div class="header-row flex-h" v-for="(row, index) in modelValue" :key="index">
      <el-input
        class="header-name"
        size="small"
        :model-value="row.name"
        :placeholder="namePlaceholder"
        @update:model-value="(val: string) => updateRow(index, 'name', val)"
      />
      <el-input
        class="header-value ml-5"
        size="small"
        :model-value="row.value"
        :placeholder="valuePlaceholder"
        @update:model-value="(val: string) => updateRow(index, 'value', val)"
      />
      <el-button class="remove-row ml-5" size="small" :title="removeText" @click="removeRow(index)">
        <Icon iconName="remove_circle_outline" size="middle" />
      </el-button>
    </div>
    <el-button class="add-row" size="small" @click="addRow"> + {{ addText }} </el-button>
  </div>
</template>

<script lang="ts" setup>
  import type { PropType } from "vue";
  import type { HeaderRow } from "@/types/app";
  import Icon from "./Icon.vue";

  /*global defineProps, defineEmits*/
  const props = defineProps({
    modelValue: {
      type: Array as PropType<HeaderRow[]>,
      default: () => [],
    },
    namePlaceholder: { type: String, default: "Name" },
    valuePlaceholder: { type: String, default: "Value" },
    addText: { type: String, default: "Add" },
    removeText: { type: String, default: "Remove" },
  });
  const emits = defineEmits<{
    (e: "update:modelValue", rows: HeaderRow[]): void;
  }>();

  // Never mutate the prop: always emit a fresh array of fresh row objects.
  const cloneRows = (): HeaderRow[] => props.modelValue.map((row: HeaderRow) => ({ ...row }));

  const updateRow = (index: number, key: keyof HeaderRow, val: string) => {
    const rows = cloneRows();
    rows[index][key] = val;
    emits("update:modelValue", rows);
  };

  const addRow = () => {
    emits("update:modelValue", [...cloneRows(), { name: "", value: "" }]);
  };

  const removeRow = (index: number) => {
    const rows = cloneRows();
    rows.splice(index, 1);
    emits("update:modelValue", rows);
  };
</script>
<style lang="scss" scoped>
  .header-row {
    align-items: center;
    margin-bottom: 5px;
  }

  .header-name {
    width: 200px;
  }

  .header-value {
    width: 300px;
  }
</style>
