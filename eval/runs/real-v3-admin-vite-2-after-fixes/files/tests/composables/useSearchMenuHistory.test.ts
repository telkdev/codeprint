import type { RouteRecordRaw } from "vue-router"
import { useSearchMenuHistory } from "@@/composables/useSearchMenuHistory"
import { getSearchMenuHistory } from "@@/utils/local-storage"
import { beforeEach, describe, expect, it } from "vitest"

const menus = ["A", "B", "C", "D", "E", "F"].map(name => ({ name, path: `/${name}`, meta: { title: name } })) as RouteRecordRaw[]

describe("useSearchMenuHistory", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it("最新访问的排在最前，且不重复", () => {
    const { historyMenus, addHistory } = useSearchMenuHistory(() => menus)
    addHistory("A")
    addHistory("B")
    addHistory("A")
    expect(historyMenus.value.map(menu => menu.name)).toEqual(["A", "B"])
  })

  it("最多保留 5 条", () => {
    const { historyMenus, addHistory } = useSearchMenuHistory(() => menus)
    menus.forEach(menu => addHistory(menu.name as string))
    expect(historyMenus.value.map(menu => menu.name)).toEqual(["F", "E", "D", "C", "B"])
  })

  it("保存到 localStorage 并在下次读取", () => {
    useSearchMenuHistory(() => menus).addHistory("C")
    expect(getSearchMenuHistory()).toEqual(["C"])
    expect(useSearchMenuHistory(() => menus).historyMenus.value.map(menu => menu.name)).toEqual(["C"])
  })

  it("过滤掉已不存在的菜单", () => {
    const { historyMenus, addHistory } = useSearchMenuHistory(() => menus)
    addHistory("X")
    addHistory("A")
    expect(historyMenus.value.map(menu => menu.name)).toEqual(["A"])
  })
})
