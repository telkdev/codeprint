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
    <div v-for="row in rows" :key="row.id" class="header-row flex-h">
      <el-input
        class="header-name"
        size="small"
        :model-value="row.name"
        :placeholder="t('headerName')"
        @update:model-value="(name: string) => handleUpdate(row.id, { name })"
      />
      <el-input
        class="header-value ml-5"
        size="small"
        :model-value="row.value"
        :placeholder="t('headerValue')"
        @update:model-value="(value: string) => handleUpdate(row.id, { value })"
      />
      <el-button class="remove-row ml-5" size="small" link @click="handleRemove(row.id)">
        <Icon iconName="remove_circle_outline" size="middle" />
      </el-button>
    </div>
    <el-button class="add-row" size="small" @click="handleAdd">
      {{ t("addHeader") }}
    </el-button>
  </div>
</template>
<script lang="ts" setup>
  import { useI18n } from "vue-i18n";
  import type { HeaderRow } from "@/types/settings";
  import uuid from "@/utils/uuid";

  /*global defineModel */
  const rows = defineModel<HeaderRow[]>({ default: () => [] });
  const { t } = useI18n();

  function handleAdd() {
    rows.value = [...rows.value, { id: uuid(), name: "", value: "" }];
  }

  function handleUpdate(id: string, patch: Partial<Omit<HeaderRow, "id">>) {
    rows.value = rows.value.map((row: HeaderRow) => (row.id === id ? { ...row, ...patch } : row));
  }

  function handleRemove(id: string) {
    rows.value = rows.value.filter((row: HeaderRow) => row.id !== id);
  }
</script>
<style lang="scss" scoped>
  .header-rows {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .header-row {
    align-items: center;
  }

  .header-name {
    width: 180px;
  }

  .header-value {
    width: 260px;
  }

  .add-row {
    align-self: flex-start;
  }
</style>
