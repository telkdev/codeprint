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
      <input
        class="header-name"
        type="text"
        :value="row.name"
        :placeholder="namePlaceholder"
        @input="updateRow(index, 'name', ($event.target as HTMLInputElement).value)"
      />
      <input
        class="header-value ml-5"
        type="text"
        :value="row.value"
        :placeholder="valuePlaceholder"
        @input="updateRow(index, 'value', ($event.target as HTMLInputElement).value)"
      />
      <button type="button" class="header-remove ml-5" :title="removeText" @click="removeRow(index)">
        {{ removeText }}
      </button>
    </div>
    <button type="button" class="header-add" @click="addRow">{{ addText }}</button>
  </div>
</template>
<script lang="ts" setup>
  import type { PropType } from "vue";
  import type { HeaderRow } from "@/types/app";

  /*global defineProps, defineEmits */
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
  const emit = defineEmits<{ (e: "update:modelValue", rows: HeaderRow[]): void }>();

  function updateRow(index: number, key: keyof HeaderRow, val: string) {
    emit(
      "update:modelValue",
      props.modelValue.map((row, i) => (i === index ? { ...row, [key]: val } : { ...row })),
    );
  }
  function addRow() {
    emit("update:modelValue", [...props.modelValue.map((row) => ({ ...row })), { name: "", value: "" }]);
  }
  function removeRow(index: number) {
    emit(
      "update:modelValue",
      props.modelValue.filter((_, i) => i !== index).map((row) => ({ ...row })),
    );
  }
</script>
<style lang="scss" scoped>
  .header-row {
    margin-bottom: 5px;
    align-items: center;
  }

  input {
    outline: 0;
    height: 25px;
    width: 160px;
    padding: 0 5px;
    border-radius: 3px;
    border: 1px solid $disabled-color;
    color: inherit;
    background: 0;
  }

  button {
    height: 25px;
    padding: 0 8px;
    border-radius: 3px;
    border: 1px solid $disabled-color;
    color: inherit;
    background: 0;
    cursor: pointer;
  }
</style>
