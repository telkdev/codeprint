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
import HeaderRows from "@/views/settings/components/HeaderRows.vue";
import type { HeaderRow } from "@/types/settings";

vi.mock("vue-i18n", () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

const rows: HeaderRow[] = [
  { id: "a1", name: "X-Tenant", value: "acme" },
  { id: "b2", name: "Authorization", value: "Bearer token" },
];

function mountRows(modelValue: HeaderRow[]) {
  const wrapper = mount(HeaderRows, {
    props: {
      modelValue,
      "onUpdate:modelValue": (value: HeaderRow[]) => wrapper.setProps({ modelValue: value }),
    },
    global: { stubs: { Icon: true } },
  });
  return wrapper;
}

function lastEmitted(wrapper: ReturnType<typeof mountRows>): HeaderRow[] {
  const events = wrapper.emitted("update:modelValue") as HeaderRow[][][];
  return events[events.length - 1][0];
}

describe("HeaderRows Component", () => {
  it("renders one row per header with its name and value", () => {
    const wrapper = mountRows(rows);
    const rendered = wrapper.findAll(".header-row");

    expect(rendered).toHaveLength(2);
    expect((rendered[0].find(".header-name input").element as HTMLInputElement).value).toBe("X-Tenant");
    expect((rendered[1].find(".header-value input").element as HTMLInputElement).value).toBe("Bearer token");
  });

  it("adds an empty row with a new id", async () => {
    const wrapper = mountRows(rows);

    await wrapper.find(".add-row").trigger("click");

    const updated = lastEmitted(wrapper);
    expect(updated).toHaveLength(3);
    expect(updated[2]).toMatchObject({ name: "", value: "" });
    expect(updated[2].id).toBeTruthy();
    expect(updated[2].id).not.toBe("a1");
    expect(wrapper.findAll(".header-row")).toHaveLength(3);
  });

  it("edits a row's name and value without mutating the input list", async () => {
    const wrapper = mountRows(rows);

    await wrapper.findAll(".header-row")[0].find(".header-name input").setValue("X-Org");
    expect(lastEmitted(wrapper)[0]).toEqual({ id: "a1", name: "X-Org", value: "acme" });

    await wrapper.findAll(".header-row")[1].find(".header-value input").setValue("Bearer other");
    expect(lastEmitted(wrapper)).toEqual([
      { id: "a1", name: "X-Org", value: "acme" },
      { id: "b2", name: "Authorization", value: "Bearer other" },
    ]);
    expect(rows[0].name).toBe("X-Tenant");
  });

  it("removes the clicked row", async () => {
    const wrapper = mountRows(rows);

    await wrapper.findAll(".header-row")[0].find(".remove-row").trigger("click");

    expect(lastEmitted(wrapper)).toEqual([rows[1]]);
    expect(wrapper.findAll(".header-row")).toHaveLength(1);
  });
});
