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
import RefreshPresets from "@/views/settings/components/RefreshPresets.vue";

vi.mock("vue-i18n", () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

describe("RefreshPresets Component", () => {
  it("renders the 5, 10, 30 and 60 second presets plus a Custom button", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 6 } });
    const buttons = wrapper.findAll("button");

    expect(buttons.map((b) => b.text())).toEqual(["5s", "10s", "30s", "60s", "custom"]);
  });

  it("highlights only the preset matching the model value", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 30 } });
    const active = wrapper.findAll(".preset.active");

    expect(active).toHaveLength(1);
    expect(active[0].text()).toBe("30s");
  });

  it("highlights nothing when the value is not a preset", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 6 } });

    expect(wrapper.findAll(".preset.active")).toHaveLength(0);
  });

  it("emits update:modelValue with the seconds when a preset is clicked", async () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 6 } });

    await wrapper.findAll("button")[1].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([[10]]);
    await wrapper.setProps({ modelValue: 10 });
    expect(wrapper.find(".preset.active").text()).toBe("10s");
  });

  it("emits custom, and no value change, when Custom is clicked", async () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 5 } });

    await wrapper.find(".preset.custom").trigger("click");

    expect(wrapper.emitted("custom")).toHaveLength(1);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });
});
