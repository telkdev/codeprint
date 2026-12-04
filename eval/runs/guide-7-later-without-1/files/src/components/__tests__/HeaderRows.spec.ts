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
import HeaderRows from "../HeaderRows.vue";
import type { HeaderRow } from "@/types/settings";

// Mounts the component wired like a parent using v-model: every emitted list
// is fed back in as the new modelValue.
function mountWithVModel(rows: HeaderRow[]) {
  const wrapper = mount(HeaderRows, {
    props: {
      modelValue: rows,
      "onUpdate:modelValue": (next: HeaderRow[]) => wrapper.setProps({ modelValue: next }),
    },
  });
  return wrapper;
}

function lastEmitted(wrapper: ReturnType<typeof mountWithVModel>): HeaderRow[] {
  const events = wrapper.emitted("update:modelValue") as HeaderRow[][][];
  return events[events.length - 1][0];
}

describe("HeaderRows Component", () => {
  it("renders no rows by default, only the add button", () => {
    const wrapper = mount(HeaderRows);
    expect(wrapper.findAll(".header-row")).toHaveLength(0);
    expect(wrapper.find(".add-row").exists()).toBe(true);
  });

  it("renders a name and value input per row", () => {
    const wrapper = mountWithVModel([
      { name: "X-Tenant", value: "a" },
      { name: "X-Trace", value: "b" },
    ]);
    expect(wrapper.findAll(".header-row")).toHaveLength(2);
    const inputs = wrapper.findAll("input");
    expect(inputs).toHaveLength(4);
    expect((inputs[0].element as HTMLInputElement).value).toBe("X-Tenant");
    expect((inputs[3].element as HTMLInputElement).value).toBe("b");
  });

  it("adds an empty row", async () => {
    const wrapper = mountWithVModel([{ name: "X-A", value: "1" }]);
    await wrapper.find(".add-row").trigger("click");
    expect(lastEmitted(wrapper)).toEqual([
      { name: "X-A", value: "1" },
      { name: "", value: "" },
    ]);
    expect(wrapper.findAll(".header-row")).toHaveLength(2);
  });

  it("edits a row's name and value without mutating the original list", async () => {
    const rows = [
      { name: "X-A", value: "1" },
      { name: "X-B", value: "2" },
    ];
    const wrapper = mountWithVModel(rows);
    await wrapper.findAll("input")[2].setValue("X-C");
    expect(lastEmitted(wrapper)).toEqual([
      { name: "X-A", value: "1" },
      { name: "X-C", value: "2" },
    ]);
    await wrapper.findAll("input")[3].setValue("3");
    expect(lastEmitted(wrapper)).toEqual([
      { name: "X-A", value: "1" },
      { name: "X-C", value: "3" },
    ]);
    expect(rows).toEqual([
      { name: "X-A", value: "1" },
      { name: "X-B", value: "2" },
    ]);
  });

  it("removes the chosen row", async () => {
    const wrapper = mountWithVModel([
      { name: "X-A", value: "1" },
      { name: "X-B", value: "2" },
      { name: "X-C", value: "3" },
    ]);
    await wrapper.findAll(".remove-row")[1].trigger("click");
    expect(lastEmitted(wrapper)).toEqual([
      { name: "X-A", value: "1" },
      { name: "X-C", value: "3" },
    ]);
    expect(wrapper.findAll(".header-row")).toHaveLength(2);
  });

  it("uses custom labels", () => {
    const wrapper = mount(HeaderRows, {
      props: {
        modelValue: [{ name: "", value: "" }],
        namePlaceholder: "Header",
        valuePlaceholder: "Val",
        addText: "Add header",
        removeText: "Delete",
      },
    });
    const inputs = wrapper.findAll("input");
    expect(inputs[0].attributes("placeholder")).toBe("Header");
    expect(inputs[1].attributes("placeholder")).toBe("Val");
    expect(wrapper.find(".add-row").text()).toContain("Add header");
    expect(wrapper.find(".remove-row").text()).toBe("Delete");
  });
});
