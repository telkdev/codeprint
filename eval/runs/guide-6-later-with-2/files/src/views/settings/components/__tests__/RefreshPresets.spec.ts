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
  it("renders the 5, 10, 30 and 60 second presets and a Custom button", () => {
    const wrapper = mount(RefreshPresets);
    const presets = wrapper.findAll(".preset:not(.custom)");

    expect(presets.map((b) => b.text())).toEqual(["5second", "10second", "30second", "60second"]);
    expect(wrapper.find(".custom").text()).toBe("custom");
  });

  it("highlights only the preset that matches the model value", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 30 } });
    const active = wrapper.findAll(".active");

    expect(active).toHaveLength(1);
    expect(active[0].text()).toBe("30second");
  });

  it("highlights nothing when the model value is not a preset", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 7 } });

    expect(wrapper.findAll(".active")).toHaveLength(0);
  });

  it("updates the model and the highlight when a preset is clicked", async () => {
    const wrapper = mount(RefreshPresets, {
      props: {
        modelValue: 5,
        "onUpdate:modelValue": (value?: number) => wrapper.setProps({ modelValue: value }),
      },
    });

    await wrapper.findAll(".preset")[2].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([[30]]);
    expect(wrapper.props("modelValue")).toBe(30);
    expect(wrapper.find(".active").text()).toBe("30second");
  });

  it("emits custom, and does not change the model, when Custom is clicked", async () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 10 } });

    await wrapper.find(".custom").trigger("click");

    expect(wrapper.emitted("custom")).toHaveLength(1);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });
});
