import { beforeEach, describe, expect, it, vi } from "vitest"
import { z } from "zod"

import { clearPendingRequests, pendingRequestStore } from "./pending-request"

const schema = z.object({ requestId: z.string(), amount: z.string() })
const store = (userId = "u1", name = "receive:o1") => pendingRequestStore({ userId, name, schema })
const body = { requestId: "a", amount: "715" }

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

describe("pendingRequestStore", () => {
  it("อ่านคำขอเดิมได้ เฉพาะผู้ใช้และรายการเดียวกัน", () => {
    store().save(body)
    expect(store().read()).toEqual(body)
    expect(store("u2").read()).toBeNull()
    expect(store("u1", "refund:o1").read()).toBeNull()
    expect(store("u1", "receive:o2").read()).toBeNull()
  })

  it("คำตอบที่มาช้าของคำขอก่อน ไม่ลบคำขอที่ใหม่กว่า", () => {
    store().save({ ...body, requestId: "b" })
    store().remove("a")
    expect(store().read()?.requestId).toBe("b")
    store().remove("b")
    expect(store().read()).toBeNull()
  })

  it.each(["ไม่ใช่ JSON", '{"requestId":"a"}', "null"])("ไม่ใช้ค่าที่ผิดรูปแบบ %s", (text) => {
    store().save(body)
    sessionStorage.setItem(sessionStorage.key(0)!, text)
    expect(store().read()).toBeNull()
  })

  it("เบราว์เซอร์ไม่ให้เก็บข้อมูล ยังบันทึกเงินต่อได้", () => {
    const refuse = () => {
      throw new Error("SecurityError")
    }
    vi.stubGlobal("sessionStorage", { getItem: refuse, setItem: refuse, removeItem: refuse })
    expect(() => store().save(body)).not.toThrow()
    expect(store().read()).toBeNull()
    expect(() => store().remove("a")).not.toThrow()
    expect(() => clearPendingRequests("u1")).not.toThrow()
  })
})

it("ออกจากระบบล้างทุกคำขอของผู้ใช้นั้น ไม่แตะของคนอื่นและค่าอื่น", () => {
  store().save(body)
  store("u1", "refund:o2").save(body)
  store("u2").save(body)
  sessionStorage.setItem("other", "1")

  clearPendingRequests("u1")

  expect(store().read()).toBeNull()
  expect(store("u1", "refund:o2").read()).toBeNull()
  expect(store("u2").read()).toEqual(body)
  expect(sessionStorage.getItem("other")).toBe("1")
})
