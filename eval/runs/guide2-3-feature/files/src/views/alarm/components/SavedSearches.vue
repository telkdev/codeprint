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
  <div class="saved-searches flex-h">
    <el-tag
      v-for="item in searches"
      :key="item.id"
      class="saved-search mr-5"
      size="small"
      closable
      :title="`${item.layer || '-'} / ${item.keyword || '-'}`"
      @click="apply(item)"
      @close="remove(item)"
    >
      {{ item.name }}
    </el-tag>
  </div>
</template>
<script lang="ts" setup>
  import type { PropType } from "vue";
  import type { AlarmSavedSearch } from "@/store/modules/alarm";

  /*global defineProps, defineEmits */
  defineProps({
    searches: {
      type: Array as PropType<AlarmSavedSearch[]>,
      default: () => [],
    },
  });

  const emits = defineEmits<{
    (e: "apply", search: AlarmSavedSearch): void;
    (e: "remove", search: AlarmSavedSearch): void;
  }>();

  function apply(search: AlarmSavedSearch) {
    emits("apply", search);
  }

  function remove(search: AlarmSavedSearch) {
    emits("remove", search);
  }
</script>
<style lang="scss" scoped>
  .saved-searches {
    flex-wrap: wrap;
    padding-top: 5px;
  }

  .saved-search {
    cursor: pointer;
  }
</style>
