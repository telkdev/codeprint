/**
 * Licensed to the Apache Software Foundation (ASF) under one or more
 * contributor license agreements.  See the NOTICE file distributed with
 * this work for additional information regarding copyright ownership.
 * The ASF licenses this file to You under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with
 * the License.  You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import SavedSearches from "@/views/alarm/components/SavedSearches.vue";
import type { AlarmSavedSearch } from "@/store/modules/alarm";

const searches: AlarmSavedSearch[] = [
  { id: "1", name: "Prod services", layer: "Service", keyword: "prod" },
  { id: "2", name: "All endpoints", layer: "Endpoint", keyword: "" },
];

describe("SavedSearches Component", () => {
  it("renders one chip per saved search with its name", () => {
    const wrapper = mount(SavedSearches, { props: { searches } });
    const chips = wrapper.findAll(".el-tag");

    expect(chips.length).toBe(2);
    expect(chips[0].text()).toContain("Prod services");
    expect(chips[1].text()).toContain("All endpoints");
  });

  it("renders no chips when there are no saved searches", () => {
    const wrapper = mount(SavedSearches);

    expect(wrapper.findAll(".el-tag").length).toBe(0);
  });

  it("emits apply with the search when a chip is clicked", async () => {
    const wrapper = mount(SavedSearches, { props: { searches } });

    await wrapper.findAll(".el-tag")[1].trigger("click");

    expect(wrapper.emitted("apply")).toEqual([[searches[1]]]);
    expect(wrapper.emitted("remove")).toBeUndefined();
  });

  it("emits remove, and not apply, when a chip's x is clicked", async () => {
    const wrapper = mount(SavedSearches, { props: { searches } });

    await wrapper.findAll(".el-tag")[0].find(".el-tag__close").trigger("click");

    expect(wrapper.emitted("remove")).toEqual([[searches[0]]]);
    expect(wrapper.emitted("apply")).toBeUndefined();
  });
});
