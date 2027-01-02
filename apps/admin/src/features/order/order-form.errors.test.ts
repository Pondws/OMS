import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"

import { isResultUnknown } from "@/lib/handle-error"

import { getRefusedItems, getServerIssues, isEditLost } from "./order-form.errors"
import { cookieSet, validValues } from "./order-form.fixtures"
import { buildOrderPayload } from "./order-form.payload"

const apiError = (status: number, data: unknown = {}) =>
  new AxiosError("x", undefined, undefined, undefined, { status, data } as AxiosResponse)

describe("isResultUnknown", () => {
  it.each([
    ["หมดเวลา", new AxiosError("x", AxiosError.ETIMEDOUT), true],
    ["เน็ตหลุด", new AxiosError("x", AxiosError.ERR_NETWORK), true],
    ["เซิร์ฟเวอร์ล่มระหว่างทาง", apiError(502), true],
    ["อ่านคำตอบไม่ได้ทั้งที่ API ตอบสำเร็จ", new Error("schema"), true],
    ["ราคาเปลี่ยน", apiError(409), false],
    ["ข้อมูลไม่ถูกต้อง", apiError(400), false],
    ["ข้อมูลใหญ่เกินไป", apiError(413), false],
  ])("%s", (_label, error, expected) => expect(isResultUnknown(error)).toBe(expected))
})

describe("getRefusedItems", () => {
  const refused = [{ index: 0, skuId: "sku-1", reason: "PRICE_CHANGED", currentPrice: "480.00" }]

  it("อ่านรายการที่เปลี่ยนจาก 409", () => {
    expect(getRefusedItems(apiError(409, { message: "x", data: { items: refused } }))).toEqual([
      { index: 0, skuId: "sku-1", reason: "PRICE_CHANGED", currentPrice: "480.00" },
    ])
  })

  it("อ่านเซ็ตที่เปลี่ยน ขายไม่ได้แล้ว และตัวที่ปิดขาย ปนกับสินค้าเดี่ยวได้", () => {
    const items = [
      ...refused,
      { index: 1, setId: "set-1", reason: "SET_CHANGED", currentSet: cookieSet() },
      { index: 2, setId: "set-2", reason: "SET_CHANGED", currentSet: null },
      { index: 3, setId: "set-1", reason: "OPTION_UNAVAILABLE", skuIds: ["nut"] },
    ]
    expect(getRefusedItems(apiError(409, { data: { items } }))).toEqual(items)
  })

  it("409 เรื่องอื่นหรือรูปแบบผิด ไม่มีรายการ", () => {
    expect(getRefusedItems(apiError(409, { message: "รูปถูกใช้แล้ว" }))).toEqual([])
    expect(getRefusedItems(apiError(409, { data: { items: [{ skuId: 1 }] } }))).toEqual([])
    expect(getRefusedItems(new Error("x"))).toEqual([])
  })
})

describe("getServerIssues", () => {
  const issuesOf = (field: string) =>
    getServerIssues(apiError(400, { errors: [{ field, message: "ผิด" }] }))

  it.each([
    ["customerPhone", "customer", "walkInPhone"],
    ["items.0.quantity", "items", "items.0.quantity"],
    ["items.0.imagePaths.1", "items", "items"],
    ["dueAt", "fulfillment", "dueDay"],
    ["recipientName", "fulfillment", "address"],
    ["discount", "review", "discount"],
    ["payment.amount", "review", "depositAmount"],
    ["payment.slipPath", "review", "paymentSlip"],
    ["payment.reason", "review", "paymentReason"],
  ])("%s ไปขั้น %s ช่อง %s", (field, step, path) => {
    expect(issuesOf(field)).toEqual([{ step, path, message: "ผิด" }])
  })

  it("ช่องที่ไม่มีในฟอร์มไม่ถูกทิ้งเงียบ ๆ แต่คืนว่าง ให้แสดงข้อความรวมแทน", () => {
    expect(issuesOf("requestId")).toEqual([])
  })

  it("ลูกค้าเพิ่งถูกลบ ต้องเลือกใหม่", () => {
    expect(getServerIssues(apiError(404, { message: "ไม่พบลูกค้า" }))).toEqual([
      { step: "customer", path: "customerId", message: "ไม่พบลูกค้า" },
    ])
  })
})

describe("isEditLost", () => {
  const body = buildOrderPayload(validValues(), { requestId: "r", address: null })
  const edited = { ...body, instructions: "ไม่ใส่เทียน" }

  it("ออเดอร์ถูกสร้างจากครั้งก่อน แล้วเนื้อหาถูกแก้หลังจากนั้น", () => {
    expect(isEditLost(false, edited, [body])).toBe(true)
  })

  it("เปลี่ยนยอดที่รับหลังไม่รู้ผล ต้องบอกว่าไม่ถูกบันทึก", () => {
    const paid = { ...body, payment: { method: "CASH", amount: "1000" } } as const
    expect(isEditLost(false, { ...paid, payment: { method: "CASH", amount: "500" } }, [paid])).toBe(
      true,
    )
  })

  it("ส่งซ้ำเนื้อหาเดิม หรือสร้างใหม่จากเนื้อหาล่าสุด ไม่มีอะไรหาย", () => {
    expect(isEditLost(false, { ...body }, [body])).toBe(false)
    expect(isEditLost(true, edited, [body])).toBe(false)
  })
})
