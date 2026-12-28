import { describe, expect, it } from "vitest"

import { isSidebarOpen, readSidebarCookie } from "./sidebar-state"

describe("readSidebarCookie", () => {
  it.each([
    ["", true],
    ["sidebar_state=true", true],
    ["sidebar_state=false", false],
    ["theme=a; sidebar_state=false; other=b", false],
    ["old_sidebar_state=false", true],
  ])("%j ได้ %s", (cookie, expected) => {
    expect(readSidebarCookie(cookie)).toBe(expected)
  })
})

describe("isSidebarOpen", () => {
  it("แท็บเล็ตไม่สนใจค่าที่จำไว้ของเดสก์ท็อป", () => {
    expect(
      isSidebarOpen({ isTablet: true, tabletOpen: false, desktopChoice: true, savedOpen: true }),
    ).toBe(false)
  })

  it("เดสก์ท็อปใช้ค่าจาก cookie จนกว่าจะกดเปลี่ยน", () => {
    const desktop = { isTablet: false, tabletOpen: false }

    expect(isSidebarOpen({ ...desktop, savedOpen: false })).toBe(false)
    expect(isSidebarOpen({ ...desktop, savedOpen: false, desktopChoice: true })).toBe(true)
  })
})
