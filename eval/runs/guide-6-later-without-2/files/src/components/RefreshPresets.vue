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
  <div class="refresh-presets" role="group">
    <button
      v-for="seconds in presets"
      :key="seconds"
      type="button"
      class="preset"
      :class="{ active: seconds === modelValue }"
      :aria-pressed="seconds === modelValue"
      @click="select(seconds)"
    >
      {{ seconds }}{{ t("second") }}
    </button>
    <button
      type="button"
      class="preset custom"
      :class="{ active: !isPreset }"
      :aria-pressed="!isPreset"
      @click="emit('custom')"
    >
      {{ t("custom") }}
    </button>
  </div>
</template>
<script lang="ts" setup>
  import { computed } from "vue";
  import type { PropType } from "vue";
  import { useI18n } from "vue-i18n";

  /*global defineProps, defineEmits */
  const props = defineProps({
    modelValue: {
      type: Number,
      default: undefined,
    },
    presets: {
      type: Array as PropType<number[]>,
      default: () => [5, 10, 30, 60],
    },
  });
  const emit = defineEmits<{
    (e: "update:modelValue", value: number): void;
    (e: "custom"): void;
  }>();
  const { t } = useI18n();

  const isPreset = computed(() => props.modelValue !== undefined && props.presets.includes(props.modelValue));

  function select(seconds: number) {
    if (seconds === props.modelValue) {
      return;
    }
    emit("update:modelValue", seconds);
  }
</script>
<style lang="scss" scoped>
  .refresh-presets {
    display: inline-flex;
    gap: 4px;
  }

  .preset {
    font-size: 12px;
    line-height: 20px;
    padding: 0 8px;
    border: 1px solid $disabled-color;
    border-radius: 3px;
    background: transparent;
    color: inherit;
    cursor: pointer;

    &:hover {
      border-color: $active-color;
      color: $active-color;
    }

    &.active {
      border-color: $active-color;
      background-color: $active-color;
      color: #fff;
    }
  }
</style>
