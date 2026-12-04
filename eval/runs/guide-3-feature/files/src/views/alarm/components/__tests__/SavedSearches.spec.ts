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

import { describe, it, expect, vi } from "vitest";
import { mount } from "@vue/test-utils";
import SavedSearches from "@/views/alarm/components/SavedSearches.vue";
import type { SavedAlarmSearch } from "@/types/alarm";

vi.mock("vue-i18n", () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

const searches: SavedAlarmSearch[] = [
  { id: "a1", name: "Slow services", layer: "Service", keyword: "slow" },
  { id: "b2", name: "Endpoint errors", layer: "Endpoint", keyword: "error" },
];

describe("SavedSearches Component", () => {
  it("renders nothing when there are no saved searches", () => {
    const wrapper = mount(SavedSearches, { props: { searches: [] } });

    expect(wrapper.find(".saved-searches").exists()).toBe(false);
  });

  it("renders one chip per saved search, labelled with its name", () => {
    const wrapper = mount(SavedSearches, { props: { searches } });
    const chips = wrapper.findAll(".el-tag");

    expect(chips).toHaveLength(2);
    expect(chips[0].text()).toContain("Slow services");
    expect(chips[1].text()).toContain("Endpoint errors");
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
