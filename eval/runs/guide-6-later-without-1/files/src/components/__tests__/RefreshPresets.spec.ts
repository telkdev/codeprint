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
import { defineComponent, ref } from "vue";
import RefreshPresets from "../RefreshPresets.vue";

const PRESET_SELECTOR = "button.preset:not(.custom)";

describe("RefreshPresets Component", () => {
  it("renders the default presets plus a Custom button", () => {
    const wrapper = mount(RefreshPresets);

    expect(wrapper.findAll(PRESET_SELECTOR).map((b) => b.text())).toEqual(["5s", "10s", "30s", "60s"]);
    expect(wrapper.find("button.custom").text()).toBe("Custom");
  });

  it("uses the provided presets, unit and custom label", () => {
    const wrapper = mount(RefreshPresets, {
      props: { presets: [15, 45], unit: "秒", customLabel: "自定义" },
    });

    expect(wrapper.findAll(PRESET_SELECTOR).map((b) => b.text())).toEqual(["15秒", "45秒"]);
    expect(wrapper.find("button.custom").text()).toBe("自定义");
  });

  it("highlights only the selected preset", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 30 } });
    const buttons = wrapper.findAll(PRESET_SELECTOR);

    expect(buttons.map((b) => b.classes("active"))).toEqual([false, false, true, false]);
    expect(buttons[2].attributes("aria-pressed")).toBe("true");
    expect(buttons[0].attributes("aria-pressed")).toBe("false");
  });

  it("highlights nothing when the value is not a preset", () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 6 } });

    expect(wrapper.findAll("button.active")).toHaveLength(0);
  });

  it("emits update:modelValue with the clicked preset", async () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 5 } });

    await wrapper.findAll(PRESET_SELECTOR)[3].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([[60]]);
    expect(wrapper.emitted("custom")).toBeUndefined();
  });

  it("does not emit when clicking the already selected preset", async () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 10 } });

    await wrapper.findAll(PRESET_SELECTOR)[1].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("emits custom when the Custom button is clicked", async () => {
    const wrapper = mount(RefreshPresets, { props: { modelValue: 10 } });

    await wrapper.find("button.custom").trigger("click");

    expect(wrapper.emitted("custom")).toHaveLength(1);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("works with v-model in a parent", async () => {
    const Parent = defineComponent({
      components: { RefreshPresets },
      setup() {
        return { seconds: ref(5) };
      },
      template: `<RefreshPresets v-model="seconds" />`,
    });
    const wrapper = mount(Parent);

    await wrapper.findAll("button.preset")[2].trigger("click");

    expect((wrapper.vm as unknown as { seconds: number }).seconds).toBe(30);
    expect(wrapper.find("button.active").text()).toBe("30s");
  });
});
