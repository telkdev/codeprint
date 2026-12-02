import { getSearchMenuHistory, setSearchMenuHistory } from "@@/utils/local-storage"
import { describe, expect, it } from "vitest"

describe("searchMenuHistory", () => {
  it("empty by default", () => {
    localStorage.clear()
    expect(getSearchMenuHistory()).toEqual([])
  })

  it("round trip", () => {
    setSearchMenuHistory(["Dashboard", "Notes"])
    expect(getSearchMenuHistory()).toEqual(["Dashboard", "Notes"])
  })
})
