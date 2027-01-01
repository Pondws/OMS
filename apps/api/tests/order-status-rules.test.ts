import { describe, expect, it } from "vitest"

import { OrderStatus, Prisma, type UserRole } from "../generated/prisma/client"
import {
  findStep,
  statusSteps,
  TRANSITIONS,
  type StatusFacts,
  type StockLine,
} from "../src/modules/order/order.status"

const decimal = (value: string) => new Prisma.Decimal(value)
const line = (overrides: Partial<StockLine> = {}): StockLine => ({
  skuId: "a",
  label: "เค้กส้ม ORANGE-1",
  quantity: 2,
  stock: 5,
  isDeleted: false,
  ...overrides,
})
/** จ่ายครบ ไม่มีเค้กสั่งทำ และของพอ จึงเหลือแค่กฎของแต่ละแถว */
const facts = (overrides: Partial<StatusFacts> = {}): StatusFacts => ({
  role: "MANAGER",
  status: "PENDING",
  total: decimal("1000"),
  receivedAmount: decimal("1000"),
  refundedAmount: decimal("0"),
  refundedAfterCompletion: new Prisma.Decimal(0),
  pendingAmount: decimal("0"),
  hasCustomCake: false,
  stockLines: [],
  ...overrides,
})
const messagesOf = (step: { blockers: { message: string }[] } | undefined) =>
  step?.blockers.map(({ message }) => message).join(" ")

type Row = [OrderStatus, OrderStatus, "edit" | "manage", boolean]
/** คัดลอกจากตารางสถานะในแผน */
const PLAN: Row[] = [
  ["PENDING", "CONFIRMED", "edit", false],
  ["CONFIRMED", "IN_PRODUCTION", "edit", false],
  ["CONFIRMED", "READY", "edit", false],
  ["IN_PRODUCTION", "READY", "edit", false],
  ["READY", "COMPLETED", "edit", false],
  ["CONFIRMED", "PENDING", "edit", true],
  ["IN_PRODUCTION", "CONFIRMED", "manage", true],
  ["READY", "IN_PRODUCTION", "manage", true],
  ["PENDING", "CANCELLED", "edit", true],
  ["CONFIRMED", "CANCELLED", "edit", true],
  ["IN_PRODUCTION", "CANCELLED", "manage", true],
  ["READY", "CANCELLED", "manage", true],
]

/** แถวที่ทำได้ด้วยสิทธิ์งานผลิต แม้ไม่มีสิทธิ์ออเดอร์ */
const KITCHEN_ROWS = ["CONFIRMED>IN_PRODUCTION", "CONFIRMED>READY", "IN_PRODUCTION>READY"]

it("มีเฉพาะแถวที่อยู่ในแผน", () => {
  const pairs = (rows: { from: OrderStatus; to: OrderStatus }[]) =>
    rows.map(({ from, to }) => `${from}>${to}`).sort()
  expect(pairs(TRANSITIONS)).toEqual(pairs(PLAN.map(([from, to]) => ({ from, to }))))
})

describe.each(PLAN)("%s ไป %s", (from, to, level, needsReason) => {
  it.each<[UserRole, boolean]>([
    ["ADMIN", true],
    ["MANAGER", true],
    ["STAFF", level === "edit"],
    ["KITCHEN", KITCHEN_ROWS.includes(`${from}>${to}`)],
  ])("%s ทำได้ = %s", (role, isAllowed) => {
    const step = findStep(facts({ role, status: from }), to)
    expect(step?.isAllowed).toBe(isAllowed)
    expect(step?.blockers.map(({ code }) => code)).toEqual(isAllowed ? [] : ["ROLE"])
    expect(step?.needs).toEqual(needsReason ? ["REASON"] : [])
  })
})

it.each(["COMPLETED", "CANCELLED"] as const)("%s เปลี่ยนต่อไม่ได้", (status) => {
  expect(statusSteps(facts({ status }))).toEqual([])
})

describe("ขั้นถัดไปที่เป็นปุ่มหลัก", () => {
  it.each<[OrderStatus, boolean, OrderStatus]>([
    ["PENDING", true, "CONFIRMED"],
    ["CONFIRMED", true, "IN_PRODUCTION"],
    ["CONFIRMED", false, "READY"],
    ["IN_PRODUCTION", true, "READY"],
    ["IN_PRODUCTION", false, "READY"],
    ["READY", true, "COMPLETED"],
  ])("%s มีเค้กสั่งทำ = %s คือ %s", (status, hasCustomCake, expected) => {
    const primary = statusSteps(facts({ status, hasCustomCake })).filter((s) => s.isPrimary)
    expect(primary.map(({ to }) => to)).toEqual([expected])
  })
})

describe("มัดจำตอนยืนยัน", () => {
  const confirm = (overrides: Partial<StatusFacts>) =>
    findStep(facts({ receivedAmount: decimal("499.99"), ...overrides }), "CONFIRMED")

  it("ขาดมัดจำ พนักงานทำไม่ได้ ผู้จัดการต้องมีเหตุผล", () => {
    const staff = confirm({ role: "STAFF" })
    expect(staff).toMatchObject({ isAllowed: false, blockers: [{ code: "ROLE" }] })
    expect(messagesOf(staff)).toContain("฿0.01")
    const manager = confirm({})
    expect(manager).toMatchObject({ isAllowed: true, needs: ["REASON"] })
    expect(manager?.notices.join()).toContain("฿0.01")
  })

  it("ครบพอดี ยอดต่ำกว่า 500 หรือไม่มียอด ยืนยันได้เลย", () => {
    for (const money of [
      { receivedAmount: decimal("500") },
      { total: decimal("499.99"), receivedAmount: decimal("0") },
      { total: decimal("0"), receivedAmount: decimal("0") },
    ]) {
      expect(confirm({ role: "STAFF", ...money })).toMatchObject({ isAllowed: true, needs: [] })
    }
  })

  it("สลิปที่รอตรวจไม่นับ แต่บอกให้ไปตรวจ และเงินที่คืนแล้วไม่นับ", () => {
    const waiting = confirm({
      role: "STAFF",
      receivedAmount: decimal("0"),
      pendingAmount: decimal("500"),
    })
    expect(waiting?.isAllowed).toBe(false)
    expect(messagesOf(waiting)).toContain("รอตรวจ ฿500.00")

    const refunded = { receivedAmount: decimal("500"), refundedAmount: decimal("1") }
    expect(confirm({ role: "STAFF", ...refunded })?.isAllowed).toBe(false)
  })
})

describe("ยอดค้างตอนส่งมอบ", () => {
  it("ค้างแม้หนึ่งสตางค์ พนักงานทำไม่ได้ ผู้จัดการต้องมีเหตุผล", () => {
    const owing = { status: "READY", receivedAmount: decimal("999.99") } as const
    const staff = findStep(facts({ role: "STAFF", ...owing }), "COMPLETED")
    expect(staff).toMatchObject({ isAllowed: false, blockers: [{ code: "ROLE" }] })
    expect(messagesOf(staff)).toContain("฿0.01")
    expect(findStep(facts(owing), "COMPLETED")).toMatchObject({
      isAllowed: true,
      needs: ["REASON"],
    })
  })

  it("สลิปรอตรวจไม่นับว่าจ่ายแล้ว ส่วนรับเกินไม่ขวางการส่งมอบ", () => {
    const base = { role: "STAFF", status: "READY" } as const
    const waiting = { receivedAmount: decimal("0"), pendingAmount: decimal("1000") }
    expect(findStep(facts({ ...base, ...waiting }), "COMPLETED")?.isAllowed).toBe(false)
    const over = { receivedAmount: decimal("1100") }
    expect(findStep(facts({ ...base, ...over }), "COMPLETED")?.isAllowed).toBe(true)
  })
})

describe("พร้อมส่งหรือรับ", () => {
  it("มีเค้กสั่งทำ ข้ามขั้นผลิตไม่ได้ แต่ผลิตแล้วไปต่อได้", () => {
    const step = findStep(facts({ status: "CONFIRMED", hasCustomCake: true }), "READY")
    expect(step).toMatchObject({ isAllowed: false, blockers: [{ code: "STATE" }] })
    const made = facts({ status: "IN_PRODUCTION", hasCustomCake: true })
    expect(findStep(made, "READY")?.isAllowed).toBe(true)
  })

  it("ของไม่พอบอกทุก SKU ที่ขาดและจำนวนที่ขาด ไม่บอก SKU ที่พอ", () => {
    const stockLines = [
      line({ stock: 2 }),
      line({ skuId: "b", label: "เค้กชา TEA-1", quantity: 7, stock: 3 }),
      line({ skuId: "c", label: "คุกกี้ COOKIE-1", quantity: 1, stock: 0 }),
    ]
    const step = findStep(facts({ status: "IN_PRODUCTION", stockLines }), "READY")
    expect(step).toMatchObject({ isAllowed: false, blockers: [{ code: "STATE" }] })
    expect(messagesOf(step)).toContain("เค้กชา TEA-1 ขาด 4 ชิ้น")
    expect(messagesOf(step)).toContain("คุกกี้ COOKIE-1 ขาด 1 ชิ้น")
    expect(messagesOf(step)).not.toContain("ORANGE-1")
  })

  it("SKU ที่ถูกลบไม่นับว่าขาด แต่บอกว่าจะไม่ตัด", () => {
    const stockLines = [line({ stock: 0, isDeleted: true })]
    const step = findStep(facts({ status: "IN_PRODUCTION", stockLines }), "READY")
    expect(step?.isAllowed).toBe(true)
    expect(step?.notices.join()).toContain("จะไม่ตัดสต็อกของ เค้กส้ม ORANGE-1")
  })
})

describe("คืนสต็อกแล้วเกินจำนวนสูงสุด", () => {
  it.each(["IN_PRODUCTION", "CANCELLED"] as const)("ไป %s ไม่ได้ และบอกเฉพาะ SKU ที่เกิน", (to) => {
    const stockLines = [
      line({ stock: 999_998 }),
      line({ skuId: "b", label: "เค้กชา TEA-1", stock: 999_999 }),
      line({ skuId: "c", label: "คุกกี้ COOKIE-1", stock: 999_999, isDeleted: true }),
    ]
    const step = findStep(facts({ status: "READY", stockLines }), to)
    expect(step).toMatchObject({ isAllowed: false, blockers: [{ code: "STATE" }], notices: [] })
    expect(messagesOf(step)).toContain("เค้กชา TEA-1")
    expect(messagesOf(step)).toContain("1,000,000")
    expect(messagesOf(step)).not.toMatch(/ORANGE-1|COOKIE-1/)
  })

  it("ส่งมอบไม่ได้คืนสต็อก จึงไม่ติด", () => {
    const stockLines = [line({ stock: 1_000_000 })]
    expect(findStep(facts({ status: "READY", stockLines }), "COMPLETED")?.isAllowed).toBe(true)
  })
})

describe("ยกเลิก", () => {
  it("เลือกคืนสต็อกหรือของเสียเฉพาะเมื่อมีของที่ตัดไปแล้วและยังไม่ถูกลบ", () => {
    const needs = (overrides: Partial<StatusFacts>) =>
      findStep(facts({ status: "READY", ...overrides }), "CANCELLED")?.needs
    expect(needs({ stockLines: [line()] })).toEqual(["REASON", "STOCK_CHOICE"])
    expect(needs({ stockLines: [] })).toEqual(["REASON"])
    expect(needs({ stockLines: [line({ isDeleted: true })] })).toEqual(["REASON"])
    expect(needs({ status: "IN_PRODUCTION", stockLines: [line()] })).toEqual(["REASON"])
  })

  it("เงินที่ต้องคืนคือรับสุทธิทั้งหมด และขั้นอื่นไม่มี", () => {
    const steps = statusSteps(
      facts({ receivedAmount: decimal("700"), refundedAmount: decimal("50.50") }),
    )
    expect(steps.map(({ to, amountToReturn }) => [to, amountToReturn?.toFixed(2)])).toEqual([
      ["CONFIRMED", undefined],
      ["CANCELLED", "649.50"],
    ])
  })
})
