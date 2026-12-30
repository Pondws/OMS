import { describe, expect, it } from "vitest"

import { address, customItem, validValues } from "./order-form.fixtures"
import { buildOrderPayload } from "./order-form.payload"

const build = (override: Parameters<typeof validValues>[0] = {}) => {
  const values = validValues(override)
  return buildOrderPayload(values, { requestId: "r", address: values.address })
}
const DELIVERY_FIELDS = ["recipientName", "recipientPhone", "address", "postalCode", "deliveryFee"]

describe("buildOrderPayload", () => {
  it("จัดส่งส่งที่อยู่ครบ โดยไม่ส่งข้อมูลที่ใช้แค่ในหน้าจอ", () => {
    const images = [{ path: "references/a.webp", url: "blob:a" }]
    expect(build({ items: [validValues().items[0], customItem({ images })] })).toEqual({
      requestId: "r",
      channel: "LINE",
      dueAt: "2026-03-11T14:00:00+07:00",
      items: [
        { type: "SKU", skuId: "sku-1", unitPrice: "450.00", quantity: 2 },
        {
          type: "CUSTOM",
          name: "เค้กวันเกิด",
          details: "",
          cakeMessage: "สุขสันต์วันเกิด",
          unitPrice: "1200.5",
          quantity: 1,
          imagePaths: ["references/a.webp"],
        },
      ],
      discount: "0",
      allergyNote: "",
      instructions: "",
      fulfillment: "DELIVERY",
      customerId: "customer-1",
      recipientName: address.recipientName,
      recipientPhone: address.recipientPhone,
      address: address.address,
      postalCode: address.postalCode,
      deliveryFee: "60",
    })
  })

  it("รับที่ร้านไม่ส่งช่องจัดส่ง และไม่ส่งชื่อหน้าร้านเมื่อมีลูกค้า เพราะ API ตอบ 400", () => {
    const body = build({ fulfillment: "PICKUP", walkInName: "ป้าแดง", walkInPhone: "0812345678" })
    expect(body).toMatchObject({ fulfillment: "PICKUP", customerId: "customer-1" })
    for (const field of [...DELIVERY_FIELDS, "customerName", "customerPhone"]) {
      expect(body).not.toHaveProperty(field)
    }
  })

  it("ลูกค้าหน้าร้านส่งชื่อและเบอร์ แต่ไม่ส่งลูกค้าที่เคยเลือกไว้", () => {
    const body = build({ customerType: "WALK_IN", fulfillment: "PICKUP", walkInName: "ป้าแดง" })
    expect(body).toMatchObject({ customerName: "ป้าแดง", customerPhone: "" })
    expect(body).not.toHaveProperty("customerId")
  })

  it("เงินที่รับส่งไปพร้อมออเดอร์ และยังไม่ชำระต้องไม่ส่งเงินที่เคยกรอก", () => {
    const paymentSlip = { path: "slips/a.webp", url: "blob:a" }
    const filled = { paymentMethod: "TRANSFER", paymentSlip } as const
    expect(build({ ...filled, paymentChoice: "DEPOSIT" }).payment).toEqual({
      method: "TRANSFER",
      amount: "1080.25",
      slipPath: "slips/a.webp",
    })
    expect(build({ ...filled, paymentChoice: "NONE" })).not.toHaveProperty("payment")
  })

  it("เหตุผลส่งเมื่อมีส่วนลดเท่านั้น", () => {
    expect(build({ discount: " 50 ", discountReason: "แถม" })).toMatchObject({
      discount: "50",
      discountReason: "แถม",
    })
    expect(build({ discount: "0", discountReason: "แถม" })).not.toHaveProperty("discountReason")
  })
})
