import { beforeEach, describe, expect, it, vi } from "vitest"

import { clearListQueries, getListPath, saveListQuery } from "./list-path"

const fakeStorage = () => {
  const items = new Map<string, string>()
  return {
    get length() {
      return items.size
    },
    key: (index: number) => [...items.keys()][index] ?? null,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
}

beforeEach(() => void vi.stubGlobal("sessionStorage", fakeStorage()))

describe("getListPath", () => {
  it("กลับไปรายการพร้อมตัวกรอง การเรียง และเลขหน้าล่าสุด", () => {
    saveListQuery("u1", "/orders", "status=PENDING&sortBy=total&sortDir=asc&page=3")
    saveListQuery("u1", "/orders", "status=READY&page=2")
    expect(getListPath("u1", "/orders")).toBe("/orders?status=READY&page=2")
  })

  it("แต่ละรายการจำแยกกัน แม้ path ซ้อนกัน", () => {
    saveListQuery("u1", "/products", "page=2")
    expect(getListPath("u1", "/products/tags")).toBe("/products/tags")
  })

  it("ล้างตัวกรองหรือเปิดจากเมนูแล้ว ไม่กลับไปใช้ตัวกรองเก่า", () => {
    saveListQuery("u1", "/orders", "status=PENDING")
    saveListQuery("u1", "/orders", "")
    expect(getListPath("u1", "/orders")).toBe("/orders")
  })

  it("ไม่ใช้ตัวกรองของผู้ใช้คนอื่น หรือตอนยังไม่รู้ว่าเป็นใคร", () => {
    saveListQuery("u1", "/customers", "search=สมชาย")
    saveListQuery(undefined, "/customers", "search=สมหญิง")
    expect(getListPath("u2", "/customers")).toBe("/customers")
    expect(getListPath(undefined, "/customers")).toBe("/customers")
  })

  it("ไม่จำ query ของหน้าที่ไม่ใช่รายการ", () => {
    saveListQuery("u1", "/customers/abc", "tab=orders")
    saveListQuery("u1", "/orders/new", "customer=abc")
    expect(sessionStorage.length).toBe(0)
  })

  it("เบราว์เซอร์ไม่ให้เก็บข้อมูล ยังกลับไปรายการได้", () => {
    vi.stubGlobal(
      "sessionStorage",
      new Proxy(
        {},
        {
          get: () => {
            throw new Error("SecurityError")
          },
        },
      ),
    )
    expect(() => saveListQuery("u1", "/orders", "page=2")).not.toThrow()
    expect(getListPath("u1", "/orders")).toBe("/orders")
    expect(() => clearListQueries()).not.toThrow()
  })
})

it("clearListQueries ล้างของทุกผู้ใช้ ไม่แตะค่าอื่น", () => {
  saveListQuery("u1", "/orders", "page=2")
  saveListQuery("u1", "/customers", "search=0812345678")
  saveListQuery("u2", "/orders", "page=3")
  sessionStorage.setItem("other", "1")

  clearListQueries()

  expect(sessionStorage.length).toBe(1)
  expect(sessionStorage.getItem("other")).toBe("1")
})
