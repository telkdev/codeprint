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
    <div v-for="row in rows" :key="row.id" class="flex-h header-row">
      <el-input
        class="header-name"
        size="small"
        :model-value="row.name"
        :placeholder="namePlaceholder"
        @update:model-value="handleUpdate(row.id, 'name', $event)"
      />
      <el-input
        class="header-value ml-5"
        size="small"
        :model-value="row.value"
        :placeholder="valuePlaceholder"
        @update:model-value="handleUpdate(row.id, 'value', $event)"
      />
      <el-button class="remove-row ml-5" size="small" @click="handleRemove(row.id)">
        {{ removeText }}
      </el-button>
    </div>
    <el-button class="add-row" size="small" @click="handleAdd">{{ addText }}</el-button>
  </div>
</template>
<script lang="ts" setup>
  import type { HeaderRow } from "@/types/app";

  defineProps({
    namePlaceholder: { type: String, default: "Name" },
    valuePlaceholder: { type: String, default: "Value" },
    addText: { type: String, default: "Add" },
    removeText: { type: String, default: "Remove" },
  });
  const rows = defineModel<HeaderRow[]>({ default: () => [] });

  let seq = 0;
  const createId = (): string => `${Date.now().toString(36)}-${(seq++).toString(36)}`;

  const handleAdd = () => {
    rows.value = [...rows.value, { id: createId(), name: "", value: "" }];
  };
  const handleRemove = (id: string) => {
    rows.value = rows.value.filter((row: HeaderRow) => row.id !== id);
  };
  const handleUpdate = (id: string, field: "name" | "value", text: string) => {
    rows.value = rows.value.map((row: HeaderRow) => (row.id === id ? { ...row, [field]: text } : row));
  };
</script>
<style lang="scss" scoped>
  .header-row {
    margin-bottom: 8px;
    align-items: center;
  }

  .header-name,
  .header-value {
    width: 200px;
  }
</style>
