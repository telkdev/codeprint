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
import { defineComponent, h, ref } from "vue";
import RefreshPresets from "../RefreshPresets.vue";

vi.mock("vue-i18n", () => ({
  useI18n: () => ({
    t: (key: string) => ({ second: "s", customRefresh: "Custom" }[key] ?? key),
  }),
}));

const presetButtons = (wrapper: Pick<VueWrapper, "findAll">) => wrapper.findAll("button.preset:not(.custom)");

describe("RefreshPresets Component", () => {
  it("renders the default presets plus a Custom button", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 10 } });

    expect(presetButtons(wrapper).map((b) => b.text())).toEqual(["5s", "10s", "30s", "60s"]);
    expect(wrapper.find("button.custom").text()).toBe("Custom");
  });

  it("renders presets passed via the presets prop", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 2, presets: [1, 2] } });

    expect(presetButtons(wrapper).map((b) => b.text())).toEqual(["1s", "2s"]);
  });

  it("highlights only the selected preset", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 30 } });

    const active = wrapper.findAll("button.active");
    expect(active).toHaveLength(1);
    expect(active[0].text()).toBe("30s");
    expect(active[0].attributes("aria-pressed")).toBe("true");
    expect(wrapper.find("button.custom").classes()).not.toContain("active");
  });

  it("highlights Custom when the value is not a preset", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 7 } });

    expect(presetButtons(wrapper).some((b) => b.classes().includes("active"))).toBe(false);
    expect(wrapper.find("button.custom").classes()).toContain("active");
  });

  it("emits update:modelValue when a different preset is clicked", async () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 5 } });

    await presetButtons(wrapper)[3].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([[60]]);
    expect(wrapper.emitted("custom")).toBeUndefined();
  });

  it("does not emit when the already selected preset is clicked", async () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 5 } });

    await presetButtons(wrapper)[0].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("emits custom when the Custom button is clicked", async () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 5 } });

    await wrapper.find("button.custom").trigger("click");

    expect(wrapper.emitted("custom")).toHaveLength(1);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("works with v-model and updates the highlight", async () => {
    const seconds = ref(5);
    const Host = defineComponent({
      setup: () => () =>
        h(RefreshPresets, {
          modelValue: seconds.value,
          "onUpdate:modelValue": (value: number) => (seconds.value = value),
        }),
    });
    const wrapper = mount(Host);

    await presetButtons(wrapper)[1].trigger("click");

    expect(seconds.value).toBe(10);
    expect(wrapper.find("button.active").text()).toBe("10s");
  });
});
