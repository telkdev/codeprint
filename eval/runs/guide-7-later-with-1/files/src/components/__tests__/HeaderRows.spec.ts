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
import type { VueWrapper } from "@vue/test-utils";
import HeaderRows from "@/components/HeaderRows.vue";
import type { HeaderRow } from "@/types/app";

// Mounts HeaderRows the way a parent using v-model would: each update is fed back as the new modelValue.
const createWrapper = (modelValue: HeaderRow[]) => {
  let syncModel = (rows?: HeaderRow[]) => {
    void rows;
  };
  const wrapper = mount(HeaderRows, {
    props: { modelValue, "onUpdate:modelValue": (rows?: HeaderRow[]) => syncModel(rows) },
  });
  syncModel = (rows?: HeaderRow[]) => {
    wrapper.setProps({ modelValue: rows });
  };
  return wrapper;
};

const lastEmitted = (wrapper: VueWrapper<any>): HeaderRow[] => {
  const events = wrapper.emitted("update:modelValue") || [];
  return events[events.length - 1][0] as HeaderRow[];
};

describe("HeaderRows Component", () => {
  it("renders one row per header", () => {
    const wrapper = createWrapper([
      { id: "a", name: "X-Token", value: "abc" },
      { id: "b", name: "X-Tenant", value: "t1" },
    ]);

    const rows = wrapper.findAll(".header-row");
    expect(rows.length).toBe(2);
    expect((rows[0].find(".header-name input").element as HTMLInputElement).value).toBe("X-Token");
    expect((rows[1].find(".header-value input").element as HTMLInputElement).value).toBe("t1");
  });

  it("adds an empty row with a unique id", async () => {
    const wrapper = createWrapper([{ id: "a", name: "X-Token", value: "abc" }]);

    await wrapper.find(".header-add").trigger("click");
    await wrapper.find(".header-add").trigger("click");

    const rows = lastEmitted(wrapper);
    expect(rows.length).toBe(3);
    expect(rows[1]).toMatchObject({ name: "", value: "" });
    expect(new Set(rows.map((r) => r.id)).size).toBe(3);
    expect(wrapper.findAll(".header-row").length).toBe(3);
  });

  it("edits the name and value of a row", async () => {
    const wrapper = createWrapper([
      { id: "a", name: "", value: "" },
      { id: "b", name: "Keep", value: "me" },
    ]);

    await wrapper.find(".header-name input").setValue("Authorization");
    await wrapper.find(".header-value input").setValue("Bearer x");

    expect(lastEmitted(wrapper)).toEqual([
      { id: "a", name: "Authorization", value: "Bearer x" },
      { id: "b", name: "Keep", value: "me" },
    ]);
  });

  it("removes a row", async () => {
    const wrapper = createWrapper([
      { id: "a", name: "First", value: "1" },
      { id: "b", name: "Second", value: "2" },
    ]);

    await wrapper.findAll(".header-remove")[0].trigger("click");

    expect(lastEmitted(wrapper)).toEqual([{ id: "b", name: "Second", value: "2" }]);
    expect(wrapper.findAll(".header-row").length).toBe(1);
  });

  it("does not mutate the bound array", async () => {
    const original: HeaderRow[] = [{ id: "a", name: "X", value: "1" }];
    const wrapper = createWrapper(original);

    await wrapper.find(".header-name input").setValue("Y");
    await wrapper.find(".header-add").trigger("click");

    expect(original).toEqual([{ id: "a", name: "X", value: "1" }]);
  });
});
