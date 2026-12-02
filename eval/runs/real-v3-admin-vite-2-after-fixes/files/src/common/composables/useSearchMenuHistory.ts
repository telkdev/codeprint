import type { RouteRecordRaw } from "vue-router"
import { getSearchMenuHistory, setSearchMenuHistory } from "@@/utils/local-storage"

/** 最多记录的条数 */
const MAX_LENGTH = 5

/** 搜索菜单的最近访问记录 */
export function useSearchMenuHistory(flatMenus: () => RouteRecordRaw[]) {
  /** 最近访问的菜单 name（最新的在前） */
  const historyNames = ref<string[]>(getSearchMenuHistory())

  /** 最近访问的菜单（过滤掉当前已无权限或已不存在的菜单） */
  const historyMenus = computed(() => {
    const menus = flatMenus()
    return historyNames.value
      .map(name => menus.find(menu => menu.name === name))
      .filter(menu => menu !== undefined)
  })

  /** 记录最近访问 */
  function addHistory(name: string) {
    historyNames.value = [name, ...historyNames.value.filter(item => item !== name)].slice(0, MAX_LENGTH)
    setSearchMenuHistory(historyNames.value)
  }

  return { historyMenus, addHistory }
}
