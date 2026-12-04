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
import { mount, type VueWrapper } from "@vue/test-utils";
import HeaderRows from "@/views/settings/components/HeaderRows.vue";
import type { HeaderRow } from "@/types/app";

const rows: HeaderRow[] = [
  { id: "a", name: "X-Tenant", value: "t1" },
  { id: "b", name: "Authorization", value: "Bearer abc" },
];

// Mounts with a parent-like v-model: every update is fed back as the new modelValue.
function mountRows(modelValue: HeaderRow[]): VueWrapper<any> {
  const wrapper: VueWrapper<any> = mount(HeaderRows, {
    props: { modelValue },
    attrs: {
      "onUpdate:modelValue": (value: HeaderRow[]) => wrapper.setProps({ modelValue: value }),
    },
  });
  return wrapper;
}

function lastEmitted(wrapper: VueWrapper<any>): HeaderRow[] {
  const events = wrapper.emitted("update:modelValue") as HeaderRow[][][];
  return events[events.length - 1][0];
}

describe("HeaderRows", () => {
  it("renders one row per item with its name and value", () => {
    const wrapper = mountRows(rows);
    const inputs = wrapper.findAll("input");

    expect(wrapper.findAll(".header-row")).toHaveLength(2);
    expect((inputs[0].element as HTMLInputElement).value).toBe("X-Tenant");
    expect((inputs[1].element as HTMLInputElement).value).toBe("t1");
    expect((inputs[3].element as HTMLInputElement).value).toBe("Bearer abc");
  });

  it("adds an empty row with a new id", async () => {
    const wrapper = mountRows([rows[0]]);

    await wrapper.find(".add-row").trigger("click");

    const next = lastEmitted(wrapper);
    expect(next).toHaveLength(2);
    expect(next[1]).toMatchObject({ name: "", value: "" });
    expect(next[1].id).toBeTruthy();
    expect(next[1].id).not.toBe("a");
    expect(wrapper.findAll(".header-row")).toHaveLength(2);
  });

  it("edits the name and value of a row without changing the others", async () => {
    const wrapper = mountRows(rows);

    await wrapper.findAll(".header-row")[1].find(".header-name input").setValue("X-Auth");
    expect(lastEmitted(wrapper)).toEqual([rows[0], { id: "b", name: "X-Auth", value: "Bearer abc" }]);

    await wrapper.findAll(".header-row")[0].find(".header-value input").setValue("t2");
    expect(lastEmitted(wrapper)).toEqual([
      { id: "a", name: "X-Tenant", value: "t2" },
      { id: "b", name: "X-Auth", value: "Bearer abc" },
    ]);
  });

  it("removes the clicked row", async () => {
    const wrapper = mountRows(rows);

    await wrapper.findAll(".header-row")[0].find(".remove-row").trigger("click");

    expect(lastEmitted(wrapper)).toEqual([rows[1]]);
    expect(wrapper.findAll(".header-row")).toHaveLength(1);
  });

  it("does not mutate the array passed in", async () => {
    const original = rows.map((row) => ({ ...row }));
    const wrapper = mountRows(original);

    await wrapper.find(".add-row").trigger("click");
    await wrapper.findAll(".header-row")[0].find(".header-name input").setValue("changed");

    expect(original).toEqual(rows);
  });

  it("shows custom labels", () => {
    const wrapper = mount(HeaderRows, {
      props: { modelValue: rows, addText: "Add header", removeText: "Delete", namePlaceholder: "Header" },
    });

    expect(wrapper.find(".add-row").text()).toBe("Add header");
    expect(wrapper.find(".remove-row").text()).toBe("Delete");
    expect(wrapper.find(".header-name input").attributes("placeholder")).toBe("Header");
  });
});
