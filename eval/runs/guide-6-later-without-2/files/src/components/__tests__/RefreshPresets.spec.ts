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
import { mount, type VueWrapper } from "@vue/test-utils";
import RefreshPresets from "../RefreshPresets.vue";

vi.mock("vue-i18n", () => ({
  useI18n: () => ({
    t: (key: string) => ({ second: "s", custom: "Custom" }[key] ?? key),
  }),
}));

const presetButtons = (wrapper: Pick<VueWrapper, "findAll">) => wrapper.findAll("button.preset:not(.custom)");

describe("RefreshPresets Component", () => {
  it("renders the default presets and a Custom button", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 10 } });

    expect(presetButtons(wrapper).map((b) => b.text())).toEqual(["5s", "10s", "30s", "60s"]);
    expect(wrapper.find("button.custom").text()).toBe("Custom");
  });

  it("highlights the selected preset only", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 30 } });

    const active = wrapper.findAll("button.active");
    expect(active).toHaveLength(1);
    expect(active[0].text()).toBe("30s");
    expect(active[0].attributes("aria-pressed")).toBe("true");
  });

  it("highlights Custom when the value is not a preset", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 7 } });

    const active = wrapper.findAll("button.active");
    expect(active).toHaveLength(1);
    expect(active[0].classes()).toContain("custom");
  });

  it("emits update:modelValue with the clicked preset", async () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 5 } });

    await presetButtons(wrapper)[3].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([[60]]);
  });

  it("does not emit when the already selected preset is clicked", async () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 5 } });

    await presetButtons(wrapper)[0].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("works with v-model and updates the highlight", async () => {
    const wrapper = mount(RefreshPresets, {
      props: {
        modelValue: 5,
        "onUpdate:modelValue": (value: number) => wrapper.setProps({ modelValue: value }),
      },
    });

    await presetButtons(wrapper)[1].trigger("click");

    expect(wrapper.props("modelValue")).toBe(10);
    expect(wrapper.find("button.active").text()).toBe("10s");
  });

  it("emits custom when the Custom button is clicked", async () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 5 } });

    await wrapper.find("button.custom").trigger("click");

    expect(wrapper.emitted("custom")).toHaveLength(1);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("accepts custom presets", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 15, presets: [15, 45] } });

    expect(presetButtons(wrapper).map((b) => b.text())).toEqual(["15s", "45s"]);
    expect(wrapper.find("button.active").text()).toBe("15s");
  });
});
