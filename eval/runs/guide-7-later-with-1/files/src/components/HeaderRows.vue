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
    <div class="header-row flex-h" v-for="row in rows" :key="row.id">
      <el-input
        class="header-name"
        size="small"
        :model-value="row.name"
        :placeholder="namePlaceholder"
        @update:model-value="(val: string) => handleChange(row.id, 'name', val)"
      />
      <el-input
        class="header-value ml-5"
        size="small"
        :model-value="row.value"
        :placeholder="valuePlaceholder"
        @update:model-value="(val: string) => handleChange(row.id, 'value', val)"
      />
      <el-button class="header-remove ml-5" size="small" @click="handleRemove(row.id)">-</el-button>
    </div>
    <el-button class="header-add" size="small" @click="handleAdd">+ {{ addText }}</el-button>
  </div>
</template>
<script lang="ts" setup>
  import type { HeaderRow } from "@/types/app";

  /*global defineProps, defineModel*/
  defineProps({
    namePlaceholder: { type: String, default: "Name" },
    valuePlaceholder: { type: String, default: "Value" },
    addText: { type: String, default: "Add" },
  });
  const rows = defineModel<HeaderRow[]>({ default: () => [] });

  let seq = 0;
  const createId = () => `${Date.now().toString(36)}-${(seq++).toString(36)}`;

  const handleAdd = () => {
    rows.value = [...rows.value, { id: createId(), name: "", value: "" }];
  };
  const handleRemove = (id: string) => {
    rows.value = rows.value.filter((row: HeaderRow) => row.id !== id);
  };
  const handleChange = (id: string, field: "name" | "value", val: string) => {
    rows.value = rows.value.map((row: HeaderRow) => (row.id === id ? { ...row, [field]: val } : row));
  };
</script>
<style lang="scss" scoped>
  .header-row {
    margin-bottom: 5px;
  }

  .header-name {
    width: 180px;
  }

  .header-value {
    width: 260px;
  }
</style>
