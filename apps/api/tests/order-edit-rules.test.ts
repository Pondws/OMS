import { describe, expect, it } from "vitest"

import { OrderStatus, Prisma, UserRole } from "../generated/prisma/client"
import {
  describeOrderChanges,
  editAccess,
  editNote,
  type OrderContent,
  type OrderLine,
} from "../src/modules/order/order.edit"
import { depositMissingOf } from "../src/modules/order/order.money"

const decimal = (value: string) => new Prisma.Decimal(value)

describe("editAccess", () => {
  type Expected = "yes" | "role" | "state" | "never"
  const rows: Record<OrderStatus, Record<UserRole, Expected>> = {
    PENDING: { ADMIN: "yes", MANAGER: "yes", STAFF: "yes", KITCHEN: "role" },
    CONFIRMED: { ADMIN: "yes", MANAGER: "yes", STAFF: "yes", KITCHEN: "role" },
    IN_PRODUCTION: { ADMIN: "yes", MANAGER: "yes", STAFF: "role", KITCHEN: "role" },
    READY: { ADMIN: "state", MANAGER: "state", STAFF: "state", KITCHEN: "state" },
    COMPLETED: { ADMIN: "never", MANAGER: "never", STAFF: "never", KITCHEN: "never" },
    CANCELLED: { ADMIN: "never", MANAGER: "never", STAFF: "never", KITCHEN: "never" },
  }
  const cases = Object.values(OrderStatus).flatMap((status) =>
    Object.values(UserRole).map((role) => [status, role, rows[status][role]] as const),
  )

  it.each(cases)("%s โดย %s: %s", (status, role, expected) => {
    const access = editAccess({ status, role, isCustomerErased: false })
    expect(access.isAllowed).toBe(expected === "yes")
    expect(access.isFinal).toBe(expected === "never")
    expect(access.isRoleLow).toBe(expected === "role")
    expect(!!access.blocker).toBe(expected !== "yes")
  })

  it.each(Object.values(OrderStatus))("ลูกค้าถูกลบแล้ว %s แก้ไม่ได้ไม่ว่าใคร", (status) => {
    const access = editAccess({ status, role: "ADMIN", isCustomerErased: true })
    expect(access).toMatchObject({ isAllowed: false, isFinal: true, isRoleLow: false })
  })
})

const skuLine = (override: Partial<OrderLine> = {}): OrderLine => ({
  id: "a",
  type: "SKU",
  name: "เค้กส้ม",
  variantLabel: "1 ปอนด์",
  details: null,
  cakeMessage: null,
  unitPrice: decimal("350"),
  quantity: 2,
  imagePaths: [],
  components: [],
  ...override,
})
const cake = (override: Partial<OrderLine> = {}) =>
  skuLine({
    id: "b",
    type: "CUSTOM",
    name: "เค้กน้องมิ้น",
    variantLabel: null,
    unitPrice: decimal("1200"),
    quantity: 1,
    ...override,
  })
const content = (override: Partial<OrderContent> = {}): OrderContent => ({
  channel: "LINE",
  fulfillment: "DELIVERY",
  dueAt: new Date("2027-01-15T09:00:00Z"),
  customerId: "c",
  customerName: "สมใจ",
  customerPhone: "0812345678",
  recipientName: "มานี",
  recipientPhone: "0898765432",
  address: "1 ถนนสุขุมวิท",
  postalCode: "10110",
  discount: decimal("0"),
  discountReason: null,
  deliveryFee: decimal("60"),
  allergyNote: null,
  instructions: null,
  lines: [skuLine(), cake()],
  ...override,
})
const changes = (after: Partial<OrderContent>, before: Partial<OrderContent> = {}) =>
  describeOrderChanges(content(before), content(after))

describe("describeOrderChanges", () => {
  it("เนื้อหาเดิม แม้เขียนจำนวนเงินต่างกัน ไม่มีอะไรเปลี่ยน", () => {
    expect(
      changes({ deliveryFee: decimal("60.00"), dueAt: new Date("2027-01-15T09:00:00Z") }),
    ).toEqual([])
  })

  it.each<[string, Partial<OrderContent>, string]>([
    ["ช่องทาง", { channel: "PHONE" }, "ช่องทาง: LINE เป็น โทรศัพท์"],
    [
      "วันรับตามเวลาไทย",
      { dueAt: new Date("2027-01-15T17:30:00Z") },
      "วันรับ: 15/01/2027 16:00 เป็น 16/01/2027 00:30",
    ],
    ["ลูกค้า", { customerId: "d", customerName: "ปิติ" }, "เปลี่ยนลูกค้า"],
    ["ผู้รับ", { recipientName: "ปิติ" }, "แก้ผู้รับหรือที่อยู่จัดส่ง"],
    ["เบอร์ผู้รับ", { recipientPhone: "0800000000" }, "แก้ผู้รับหรือที่อยู่จัดส่ง"],
    ["ที่อยู่", { address: "2" }, "แก้ผู้รับหรือที่อยู่จัดส่ง"],
    ["รหัสไปรษณีย์", { postalCode: null }, "แก้ผู้รับหรือที่อยู่จัดส่ง"],
    ["ค่าส่ง", { deliveryFee: decimal("0") }, "ค่าส่ง: ฿60.00 เป็น ฿0.00"],
    ["แพ้อาหาร", { allergyNote: "แพ้ถั่ว" }, "แก้ข้อมูลแพ้อาหารที่แจ้งในออเดอร์"],
    ["คำขอพิเศษ", { instructions: "โทรหาสมใจ" }, "แก้คำขอพิเศษ"],
  ])("%s", (_label, after, expected) => expect(changes(after)).toEqual([expected]))

  it("ส่วนลดบอกยอด เปลี่ยนเฉพาะเหตุผลก็บอก แต่ไม่คัดลอกข้อความ", () => {
    const discounted = { discount: decimal("50"), discountReason: "แถมคุณสมใจ" }
    expect(changes(discounted)).toEqual(["ส่วนลด: ฿0.00 เป็น ฿50.00"])
    expect(changes({ ...discounted, discountReason: "อื่น" }, discounted)).toEqual([
      "แก้เหตุผลของส่วนลด",
    ])
  })

  it("เปลี่ยนวิธีรับ ไม่บอกซ้ำว่าที่อยู่เปลี่ยน", () => {
    const pickup = {
      fulfillment: "PICKUP" as const,
      recipientName: null,
      recipientPhone: null,
      address: null,
      postalCode: null,
      deliveryFee: decimal("0"),
    }
    expect(changes(pickup)).toEqual(["วิธีรับ: จัดส่ง เป็น รับที่ร้าน", "ค่าส่ง: ฿60.00 เป็น ฿0.00"])
  })

  it("ลูกค้าหน้าร้านกับลูกค้าในระบบ", () => {
    const walkIn = { customerId: null, customerName: "ป้าแดง", customerPhone: null }
    expect(changes(walkIn)).toEqual(["เปลี่ยนลูกค้า: ลูกค้าในระบบ เป็น ลูกค้าหน้าร้าน"])
    expect(changes({}, walkIn)).toEqual(["เปลี่ยนลูกค้า: ลูกค้าหน้าร้าน เป็น ลูกค้าในระบบ"])
    expect(changes({ ...walkIn, customerPhone: "0812345678" }, walkIn)).toEqual([
      "แก้ชื่อหรือเบอร์ของลูกค้าหน้าร้าน",
    ])
  })

  it("รายการที่เพิ่ม ลบ และเปลี่ยนจำนวน พร้อมราคา", () => {
    const lines = [
      skuLine({ quantity: 5 }),
      skuLine({ id: null, name: "คุกกี้", variantLabel: null, unitPrice: decimal("80"), quantity: 3 }),
    ]
    expect(changes({ lines })).toEqual([
      "เค้กส้ม (1 ปอนด์): จำนวน 2 เป็น 5",
      "ลบเค้กสั่งทำรายการที่ 2 ฿1200.00 × 1",
      "เพิ่มคุกกี้ ฿80.00 × 3",
    ])
  })

  it("เค้กสั่งทำบอกว่าช่องไหนเปลี่ยน โดยไม่มีชื่อเค้กหรือข้อความที่อาจเป็นชื่อคน", () => {
    const edited = cake({
      name: "เค้กน้องมายด์",
      details: "ครีมสด",
      cakeMessage: "สุขสันต์วันเกิดมายด์",
      unitPrice: decimal("1500"),
      imagePaths: ["x"],
    })
    expect(changes({ lines: [skuLine(), edited] })).toEqual([
      "เค้กสั่งทำรายการที่ 2: ราคา ฿1200.00 เป็น ฿1500.00, แก้ชื่อ, แก้รายละเอียด, แก้ข้อความบนเค้ก, แก้รูปตัวอย่าง",
    ])
  })

  it("ของในเซ็ตที่ต่างกันบอกทีละตัว นับรวมทุกกลุ่ม ย้ายกลุ่มอย่างเดียวไม่ใช่การเปลี่ยน", () => {
    const part = (name: string, quantity: number, variantLabel: string | null = null) => ({
      skuId: name,
      name,
      variantLabel,
      quantity,
    })
    const set = (components: OrderLine["components"], name = "เซ็ตปีใหม่") =>
      skuLine({ type: "SET", name, variantLabel: null, components })
    const from = [part("คุกกี้เนย", 1), part("ชา", 1, "ร้อน"), part("คุกกี้เนย", 3)]
    const compare = (after: OrderLine) =>
      describeOrderChanges(content({ lines: [set(from)] }), content({ lines: [after] }))

    expect(compare(set([part("คุกกี้เนย", 4), part("ชา", 1, "ร้อน")]))).toEqual([])
    expect(compare(set([part("คุกกี้เนย", 3), part("คุกกี้ช็อก", 1)], "เซ็ตใหม่"))).toEqual([
      "เซ็ตปีใหม่ (รายการที่ 1): ชื่อเป็น เซ็ตใหม่, ลดคุกกี้เนย 4 เป็น 3, ลบชา (ร้อน) 1, เพิ่มคุกกี้ช็อก 1",
    ])
  })

  it("สลับลำดับอย่างเดียวก็เป็นการเปลี่ยน", () => {
    expect(changes({ lines: [cake(), skuLine()] })).toEqual(["เปลี่ยนลำดับรายการ"])
  })

  it("ไม่มีข้อมูลส่วนตัวในข้อความ ไม่ว่าอะไรจะเปลี่ยน", () => {
    const text = changes({
      customerId: "d",
      customerName: "ลับหนึ่ง",
      customerPhone: "0000000001",
      recipientName: "ลับสอง",
      recipientPhone: "0000000002",
      address: "ลับสาม",
      postalCode: "99999",
      allergyNote: "ลับสี่",
      instructions: "ลับห้า",
      discountReason: "ลับหก",
      discount: decimal("1"),
      lines: [cake({ id: null, name: "ลับเจ็ด", cakeMessage: "ลับแปด", details: "ลับเก้า" })],
    }).join("\n")
    expect(text).not.toMatch(/ลับ|000000|99999|สมใจ|มานี|สุขุมวิท|มิ้น/)
  })
})

it("editNote บอกยอดเก่ากับใหม่เสมอ", () => {
  expect(editNote(["ก", "ข"], decimal("100"), decimal("250.5"))).toBe(
    "ก\nข\nยอดรวม: ฿100.00 เป็น ฿250.50",
  )
  expect(editNote(["ก"], decimal("100"), decimal("100"))).toBe("ก\nยอดรวม: ฿100.00 เท่าเดิม")
})

describe("depositMissingOf", () => {
  const missing = (status: OrderStatus, receivedAmount: string, total = "1000") =>
    depositMissingOf({
      status,
      total: decimal(total),
      receivedAmount: decimal(receivedAmount),
      refundedAmount: decimal("0"),
      refundedAfterCompletion: new Prisma.Decimal(0),
    }).toFixed(2)

  it.each<[OrderStatus, string]>([
    // ยังไม่ยืนยัน ปุ่มยืนยันบอกอยู่แล้ว
    ["PENDING", "0.00"],
    ["CONFIRMED", "200.00"],
    ["IN_PRODUCTION", "200.00"],
    ["READY", "200.00"],
    ["COMPLETED", "0.00"],
    ["CANCELLED", "0.00"],
  ])("%s ขาด %s", (status, expected) => expect(missing(status, "300")).toBe(expected))

  it("มัดจำครบหรือยอดไม่ถึงเกณฑ์ ไม่ขาด", () => {
    expect(missing("CONFIRMED", "500")).toBe("0.00")
    expect(missing("CONFIRMED", "0", "499.99")).toBe("0.00")
  })
})
