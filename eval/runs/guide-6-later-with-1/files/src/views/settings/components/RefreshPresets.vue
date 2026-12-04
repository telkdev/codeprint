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
      v-for="seconds in presets"
      :key="seconds"
      type="button"
      class="preset"
      :class="{ active: seconds === model }"
      :aria-pressed="seconds === model"
      @click="handleSelect(seconds)"
    >
      {{ seconds }}{{ t("second") }}
    </button>
    <button type="button" class="preset custom" @click="handleCustom">
      {{ t("customInterval") }}
    </button>
  </div>
</template>
<script lang="ts" setup>
  import type { PropType } from "vue";
  import { useI18n } from "vue-i18n";

  /*global defineProps, defineEmits, defineModel */
  defineProps({
    presets: {
      type: Array as PropType<number[]>,
      default: () => [5, 10, 30, 60],
    },
  });
  const model = defineModel<number>();
  const emit = defineEmits<{
    (e: "custom"): void;
  }>();
  const { t } = useI18n();

  function handleSelect(seconds: number) {
    model.value = seconds;
  }

  function handleCustom() {
    emit("custom");
  }
</script>
<style lang="scss" scoped>
  .refresh-presets {
    display: inline-flex;
    align-items: center;
    vertical-align: middle;
    gap: 4px;
  }

  .preset {
    height: 22px;
    padding: 0 6px;
    font-size: 12px;
    line-height: 20px;
    color: inherit;
    cursor: pointer;
    background: none;
    border: 1px solid $disabled-color;
    border-radius: 3px;

    &:hover {
      border-color: $active-color;
    }

    &.active {
      color: #fff;
      background-color: $active-color;
      border-color: $active-color;
    }
  }
</style>
