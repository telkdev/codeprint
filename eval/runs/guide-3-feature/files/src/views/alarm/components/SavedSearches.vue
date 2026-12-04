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
  <div v-if="searches.length" class="saved-searches flex-h">
    <span class="grey mr-5">{{ t("savedSearches") }}:</span>
    <el-tag
      v-for="search in searches"
      :key="search.id"
      class="saved-search mr-5"
      size="small"
      closable
      :title="`${search.layer || 'All'} / ${search.keyword}`"
      @click="handleApply(search)"
      @close="handleRemove(search)"
    >
      {{ search.name }}
    </el-tag>
  </div>
</template>
<script lang="ts" setup>
  import type { PropType } from "vue";
  import { useI18n } from "vue-i18n";
  import type { SavedAlarmSearch } from "@/types/alarm";

  /*global defineProps, defineEmits */
  defineProps({
    searches: {
      type: Array as PropType<SavedAlarmSearch[]>,
      default: () => [],
    },
  });
  const emit = defineEmits<{
    (e: "apply", search: SavedAlarmSearch): void;
    (e: "remove", search: SavedAlarmSearch): void;
  }>();
  const { t } = useI18n();

  function handleApply(search: SavedAlarmSearch) {
    emit("apply", search);
  }

  function handleRemove(search: SavedAlarmSearch) {
    emit("remove", search);
  }
</script>
<style lang="scss" scoped>
  .saved-searches {
    flex-wrap: wrap;
    align-items: center;
    margin-top: 5px;
  }

  .saved-search {
    cursor: pointer;
  }
</style>
