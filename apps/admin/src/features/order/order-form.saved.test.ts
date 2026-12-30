import { describe, expect, it } from "vitest"

import { address, NOW, orderDetail, savedItems, sellableSku, skuItem } from "./order-form.fixtures"
import { addSku, applyRefusals } from "./order-form.items"
import { buildUpdatePayload } from "./order-form.payload"
import { getEditValues, getMoneyAfterEdit, getSavedOrder } from "./order-form.saved"
import { findInvalidStep, getStepIssues } from "./order-form.schema"
import { getAddressOptions, type OrderFormValues, type OrderStepId } from "./order-form.values"
import type { OrderType } from "./order.types"

const open = (override: Partial<OrderType.Detail> = {}) => {
  const order = orderDetail(override)
  return { values: getEditValues(order), saved: getSavedOrder(order) }
}
const build = (change: Partial<OrderFormValues> = {}, override: Partial<OrderType.Detail> = {}) => {
  const { values, saved } = open(override)
  const next = { ...values, ...change }
  return buildUpdatePayload(next, { saved, address: next.address })
}

describe("เปิดออเดอร์มาแก้", () => {
  it("ยังไม่แก้อะไร ส่งเนื้อหาเดิมทั้งหมด โดยไม่มีเงินที่รับและไม่ส่งราคาของสินค้าเดิม", () => {
    expect(build()).toEqual({
      updatedAt: "2026-03-01T00:00:00.123Z",
      channel: "LINE",
      dueAt: "2026-03-11T07:00:30.000Z",
      items: [
        { type: "SAVED_SKU", id: "item-1", quantity: 2 },
        {
          type: "CUSTOM",
          id: "item-2",
          name: "เค้กวันเกิด",
          details: "",
          cakeMessage: "HBD",
          unitPrice: "1200.50",
          quantity: 1,
          imagePaths: ["references/a.webp"],
        },
      ],
      discount: "50.00",
      discountReason: "ลูกค้าประจำ",
      allergyNote: "ถั่ว",
      instructions: "",
      fulfillment: "DELIVERY",
      customerId: "customer-1",
      recipientName: "สมใจ",
      recipientPhone: "0812345678",
      address: "1 ถนนสุขุมวิท",
      postalCode: "10110",
      deliveryFee: "60.00",
    })
  })

  it("แสดงวันรับเป็นเวลาไทย และแก้เวลาแล้วส่งเวลาใหม่", () => {
    expect(open().values).toMatchObject({ dueDay: "2026-03-11", dueTime: "14:00" })
    expect(build({ dueTime: "15:30" }).dueAt).toBe("2026-03-11T15:30:00+07:00")
  })

  it("ลูกค้าหน้าร้านที่รับที่ร้าน", () => {
    const walkIn = {
      customer: null,
      customerName: "ป้าแดง",
      customerPhone: null,
      fulfillment: "PICKUP",
    } as const
    const body = build({}, walkIn)
    expect(body).toMatchObject({ customerName: "ป้าแดง", customerPhone: "" })
    expect(body).not.toHaveProperty("customerId")
    expect(body).not.toHaveProperty("deliveryFee")
    expect(open(walkIn).values.address).toBeNull()
  })

  it("ผ่านการตรวจทุกขั้น โดยไม่ต้องเลือกการชำระเงิน", () => {
    const { values, saved } = open()
    expect(findInvalidStep(values, NOW, { canReceiveLess: false, saved })).toBeNull()
  })

  it("ที่อยู่เดิมของออเดอร์ยังเลือกกลับได้หลังเลือกที่อยู่อื่น", () => {
    const { saved } = open()
    const options = getAddressOptions([address], address, saved.address)
    expect(options.map(({ id }) => id)).toEqual([saved.address?.id, address.id])
    expect(getAddressOptions([address], saved.address, saved.address)).toHaveLength(2)
  })
})

describe("ตรวจค่าที่แก้", () => {
  const issues = (step: OrderStepId, change: Partial<OrderFormValues>, now = NOW) => {
    const { values, saved } = open()
    return getStepIssues(step, { ...values, ...change }, now, { canReceiveLess: false, saved })
  }
  const paths = (...args: Parameters<typeof issues>) => issues(...args).map(({ path }) => path)

  it("วันรับเดิมที่ผ่านไปแล้วใช้ได้ แต่เปลี่ยนแล้วต้องไม่ก่อนวันนี้", () => {
    const later = NOW + 5 * 24 * 60 * 60_000
    expect(paths("fulfillment", {}, later)).toEqual([])
    expect(paths("fulfillment", { dueTime: "15:00" }, later)).toEqual(["dueDay"])
    expect(paths("fulfillment", { dueDay: "2026-03-12" }, later)).toEqual(["dueDay"])
  })

  it("สินค้าที่ไม่ขายแล้วเก็บหรือลดได้ แต่เพิ่มไม่ได้", () => {
    const withQuantity = (quantity: string) => {
      const [sku] = savedItems()
      return { items: [{ ...sku, quantity, saved: { id: "item-1", quantity: 2, maxQuantity: 2 } }] }
    }
    expect(paths("items", withQuantity("2"))).toEqual([])
    expect(paths("items", withQuantity("1"))).toEqual([])
    expect(paths("items", withQuantity("3"))).toEqual(["items.0.quantity"])
  })
})

describe("เลือกสินค้าที่มีอยู่แล้วในออเดอร์", () => {
  it("เพิ่มจำนวนในบรรทัดเดิมด้วยราคาเดิม แม้ราคาตอนนี้เปลี่ยนไปแล้ว", () => {
    const [sku, cake] = savedItems()
    const items = addSku([sku, cake], sellableSku({ price: "999.00" }))
    expect(items).toEqual([{ ...sku, quantity: "3" }, cake])
  })

  it("SKU เดียวกันสองบรรทัด เพิ่มบรรทัดเดียว", () => {
    const [sku] = savedItems()
    const items = addSku([sku, { ...sku, key: "item-9" }], sellableSku())
    expect(items.map(({ quantity }) => quantity)).toEqual(["3", "2"])
  })
})

it("API ปฏิเสธการเพิ่มจำนวนของรายการเดิม ให้จำกัดจำนวน ไม่ใช่บังคับลบออก", () => {
  const [sku] = savedItems()
  const raised = { ...sku, quantity: "5" }
  const added = skuItem()
  const refusal = { skuId: "sku-1", reason: "INACTIVE", currentPrice: "450.00" } as const
  expect(applyRefusals([raised, added], [{ index: 0, ...refusal }])).toEqual([
    { ...raised, saved: { id: "item-1", quantity: 2, maxQuantity: 2 } },
    added,
  ])
})

it("ยอดค้างหรือยอดที่ต้องคืนหลังแก้", () => {
  expect(getMoneyAfterEdit("1000.00", "400.50")).toEqual({
    outstanding: "599.50",
    amountToReturn: "0.00",
  })
  expect(getMoneyAfterEdit("300.00", "400.50")).toEqual({
    outstanding: "0.00",
    amountToReturn: "100.50",
  })
})
