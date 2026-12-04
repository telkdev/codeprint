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
  <div class="refresh-presets">
    <button
      v-for="preset in presets"
      :key="preset"
      type="button"
      class="preset"
      :class="{ active: preset === seconds }"
      @click="handleSelect(preset)"
    >
      {{ preset }}{{ t("second") }}
    </button>
    <button type="button" class="preset custom" @click="handleCustom">{{ t("custom") }}</button>
  </div>
</template>
<script lang="ts" setup>
  import type { PropType } from "vue";
  import { useI18n } from "vue-i18n";

  defineProps({
    presets: { type: Array as PropType<number[]>, default: () => [5, 10, 30, 60] },
  });
  const seconds = defineModel<number>();
  const emit = defineEmits<{
    (e: "custom"): void;
  }>();
  const { t } = useI18n();

  const handleSelect = (preset: number) => {
    seconds.value = preset;
  };
  const handleCustom = () => {
    emit("custom");
  };
</script>
<style lang="scss" scoped>
  .refresh-presets {
    display: inline-flex;
    gap: 4px;
  }

  .preset {
    font-size: 12px;
    line-height: 20px;
    padding: 0 6px;
    border: 1px solid $disabled-color;
    border-radius: 3px;
    background: none;
    color: inherit;
    cursor: pointer;

    &:hover,
    &.active {
      border-color: $active-color;
      color: $active-color;
    }
  }
</style>
