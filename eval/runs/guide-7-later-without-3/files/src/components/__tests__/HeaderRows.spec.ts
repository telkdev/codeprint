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
import type { HeaderRow } from "@/types/app";

const mountRows = (rows: HeaderRow[], extraProps: Recordable = {}) =>
  mount(HeaderRows, {
    props: {
      modelValue: rows,
      // keep the parent's list in sync, as v-model would
      "onUpdate:modelValue": (value: HeaderRow[]) => wrapper.setProps({ modelValue: value }),
      ...extraProps,
    },
  });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let wrapper: any;

const lastEmitted = (): HeaderRow[] => {
  const events = wrapper.emitted("update:modelValue") as HeaderRow[][][];
  return events[events.length - 1][0];
};

describe("HeaderRows Component", () => {
  it("renders one pair of inputs per row with their values", () => {
    wrapper = mountRows([
      { name: "X-Tenant", value: "a" },
      { name: "Authorization", value: "Bearer t" },
    ]);

    expect(wrapper.findAll(".header-row")).toHaveLength(2);
    const inputs = wrapper.findAll("input");
    expect(inputs).toHaveLength(4);
    expect((inputs[0].element as HTMLInputElement).value).toBe("X-Tenant");
    expect((inputs[1].element as HTMLInputElement).value).toBe("a");
    expect((inputs[2].element as HTMLInputElement).value).toBe("Authorization");
    expect((inputs[3].element as HTMLInputElement).value).toBe("Bearer t");
  });

  it("renders no rows for an empty list but still offers the add button", () => {
    wrapper = mountRows([], { addText: "Add header" });

    expect(wrapper.findAll(".header-row")).toHaveLength(0);
    expect(wrapper.find(".add-row").text()).toContain("Add header");
  });

  it("adds an empty row", async () => {
    wrapper = mountRows([{ name: "A", value: "1" }]);

    await wrapper.find(".add-row").trigger("click");

    expect(lastEmitted()).toEqual([
      { name: "A", value: "1" },
      { name: "", value: "" },
    ]);
    expect(wrapper.findAll(".header-row")).toHaveLength(2);
  });

  it("edits the name and value of a row", async () => {
    wrapper = mountRows([
      { name: "A", value: "1" },
      { name: "B", value: "2" },
    ]);

    const inputs = wrapper.findAll("input");
    await inputs[2].setValue("X-Custom");
    expect(lastEmitted()).toEqual([
      { name: "A", value: "1" },
      { name: "X-Custom", value: "2" },
    ]);

    await wrapper.findAll("input")[3].setValue("42");
    expect(lastEmitted()).toEqual([
      { name: "A", value: "1" },
      { name: "X-Custom", value: "42" },
    ]);
  });

  it("removes the clicked row", async () => {
    wrapper = mountRows([
      { name: "A", value: "1" },
      { name: "B", value: "2" },
      { name: "C", value: "3" },
    ]);

    await wrapper.findAll(".remove-row")[1].trigger("click");

    expect(lastEmitted()).toEqual([
      { name: "A", value: "1" },
      { name: "C", value: "3" },
    ]);
    expect(wrapper.findAll(".header-row")).toHaveLength(2);
  });

  it("does not mutate the rows passed in", async () => {
    const rows = [{ name: "A", value: "1" }];
    const snapshot = JSON.parse(JSON.stringify(rows));
    wrapper = mount(HeaderRows, { props: { modelValue: rows } });

    await wrapper.find("input").setValue("changed");
    await wrapper.find(".add-row").trigger("click");
    await wrapper.find(".remove-row").trigger("click");

    expect(rows).toEqual(snapshot);
    expect(wrapper.emitted("update:modelValue")).toHaveLength(3);
  });

  it("uses the placeholder props", () => {
    wrapper = mountRows([{ name: "", value: "" }], {
      namePlaceholder: "Header name",
      valuePlaceholder: "Header value",
    });

    const inputs = wrapper.findAll("input");
    expect(inputs[0].attributes("placeholder")).toBe("Header name");
    expect(inputs[1].attributes("placeholder")).toBe("Header value");
  });
});
