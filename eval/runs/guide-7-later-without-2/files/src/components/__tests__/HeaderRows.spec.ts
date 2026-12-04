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

function mountWithModel(initial: HeaderRow[]) {
  const wrapper = mount(HeaderRows, {
    props: {
      modelValue: initial,
      "onUpdate:modelValue": (rows: HeaderRow[]) => wrapper.setProps({ modelValue: rows }),
    },
  });
  return wrapper;
}

function lastEmitted(wrapper: ReturnType<typeof mountWithModel>): HeaderRow[] {
  const events = wrapper.emitted("update:modelValue") as HeaderRow[][][];
  return events[events.length - 1][0];
}

describe("HeaderRows Component", () => {
  it("renders one row per header", () => {
    const wrapper = mountWithModel([
      { name: "X-Token", value: "abc" },
      { name: "X-Org", value: "1" },
    ]);
    const rows = wrapper.findAll(".header-row");
    expect(rows).toHaveLength(2);
    expect((rows[0].find(".header-name").element as HTMLInputElement).value).toBe("X-Token");
    expect((rows[1].find(".header-value").element as HTMLInputElement).value).toBe("1");
  });

  it("renders no rows by default", () => {
    const wrapper = mount(HeaderRows);
    expect(wrapper.findAll(".header-row")).toHaveLength(0);
    expect(wrapper.find(".header-add").exists()).toBe(true);
  });

  it("adds an empty row", async () => {
    const wrapper = mountWithModel([{ name: "A", value: "1" }]);
    await wrapper.find(".header-add").trigger("click");
    expect(lastEmitted(wrapper)).toEqual([
      { name: "A", value: "1" },
      { name: "", value: "" },
    ]);
    expect(wrapper.findAll(".header-row")).toHaveLength(2);
  });

  it("edits the name and value of a row", async () => {
    const wrapper = mountWithModel([
      { name: "A", value: "1" },
      { name: "B", value: "2" },
    ]);
    await wrapper.findAll(".header-name")[1].setValue("X-B");
    expect(lastEmitted(wrapper)).toEqual([
      { name: "A", value: "1" },
      { name: "X-B", value: "2" },
    ]);
    await wrapper.findAll(".header-value")[0].setValue("one");
    expect(lastEmitted(wrapper)).toEqual([
      { name: "A", value: "one" },
      { name: "X-B", value: "2" },
    ]);
  });

  it("removes a row", async () => {
    const wrapper = mountWithModel([
      { name: "A", value: "1" },
      { name: "B", value: "2" },
      { name: "C", value: "3" },
    ]);
    await wrapper.findAll(".header-remove")[1].trigger("click");
    expect(lastEmitted(wrapper)).toEqual([
      { name: "A", value: "1" },
      { name: "C", value: "3" },
    ]);
    expect(wrapper.findAll(".header-row")).toHaveLength(2);
  });

  it("does not mutate the bound array", async () => {
    const initial = [{ name: "A", value: "1" }];
    const wrapper = mountWithModel(initial);
    await wrapper.find(".header-name").setValue("Changed");
    await wrapper.find(".header-add").trigger("click");
    expect(initial).toEqual([{ name: "A", value: "1" }]);
  });
});
