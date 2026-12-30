import { createFormControl } from "react-hook-form"
import { describe, expect, it } from "vitest"

import { customItem, NOW, skuItem, validValues } from "./order-form.fixtures"
import {
  customCakeSchema,
  findInvalidStep,
  getNextStep,
  getStepIssues,
  orderFormResolver,
  STEP_FIELDS,
} from "./order-form.schema"
import { getInitialValues, type OrderFormValues, type OrderStepId } from "./order-form.values"

const paths = (step: OrderStepId, override: Partial<OrderFormValues>) =>
  getStepIssues(step, validValues(override), NOW).map(({ path }) => path)

it("ฟอร์มว่างบอกช่องที่ขาดครบทุกช่องของขั้นนั้น", () => {
  const empty = getInitialValues()
  const missing = (step: OrderStepId) => getStepIssues(step, empty, NOW).map(({ path }) => path)
  expect(missing("customer")).toEqual(["customerId", "channel"])
  expect(missing("items")).toEqual(["items"])
  expect(missing("fulfillment")).toEqual(["dueDay", "dueTime", "fulfillment"])
  expect(missing("review")).toEqual(["paymentChoice"])
})

it("กรอกครบแล้วผ่านทุกขั้น", () => {
  expect(findInvalidStep(validValues(), NOW)).toBeNull()
})

describe("ขั้นลูกค้า", () => {
  it("ลูกค้าหน้าร้านไม่ต้องบอกชื่อหรือเบอร์", () => {
    expect(paths("customer", { customerType: "WALK_IN", customerId: "" })).toEqual([])
  })

  it("เบอร์ที่กรอกต้องถูกต้อง มีขีดได้", () => {
    const walkIn = { customerType: "WALK_IN" } as const
    expect(paths("customer", { ...walkIn, walkInPhone: "081-234-5678" })).toEqual([])
    expect(paths("customer", { ...walkIn, walkInPhone: "123" })).toEqual(["walkInPhone"])
  })

  it("เบอร์ผิดที่กรอกค้างไว้ไม่ขวางเมื่อเปลี่ยนไปเลือกลูกค้า", () => {
    expect(paths("customer", { walkInPhone: "123" })).toEqual([])
  })
})

describe("ขั้นสินค้า", () => {
  it.each(["", "0", "10001", "1.5"])("จำนวน %s ใช้ไม่ได้", (quantity) => {
    expect(paths("items", { items: [customItem(), skuItem({ quantity })] })).toEqual([
      "items.1.quantity",
    ])
  })

  it("ราคาที่เปลี่ยนต้องยอมรับก่อน", () => {
    const refusal = { reason: "PRICE_CHANGED", currentPrice: "480.00" } as const
    expect(paths("items", { items: [skuItem({ refusal })] })).toEqual(["items.0.refusal"])
  })

  it("ไม่เกิน 50 รายการ และยอดไม่เกินที่ระบบเก็บได้", () => {
    expect(paths("items", { items: Array(51).fill(customItem()) })).toEqual(["items"])
    const items = [customItem({ unitPrice: "9999999999.99", quantity: "2" })]
    expect(paths("items", { items })).toEqual(["items"])
  })
})

describe("ขั้นวันและวิธีรับ", () => {
  it("ไม่รับวันที่ผ่านไปแล้วตามเวลาไทย แต่เวลาที่ผ่านไปแล้วของวันนี้ใช้ได้", () => {
    expect(paths("fulfillment", { dueDay: "2026-03-09" })).toEqual(["dueDay"])
    expect(paths("fulfillment", { dueDay: "2026-03-10", dueTime: "08:00" })).toEqual([])
  })

  it("จัดส่งต้องมีที่อยู่และค่าส่ง ส่งฟรีใส่ 0", () => {
    expect(paths("fulfillment", { address: null, deliveryFee: "" })).toEqual([
      "address",
      "deliveryFee",
    ])
    expect(paths("fulfillment", { deliveryFee: "0" })).toEqual([])
  })

  it("รับที่ร้านไม่ตรวจช่องจัดส่งที่กรอกค้างไว้", () => {
    expect(
      paths("fulfillment", { fulfillment: "PICKUP", address: null, deliveryFee: "x" }),
    ).toEqual([])
  })

  it("ลูกค้าหน้าร้านเลือกจัดส่งไม่ได้", () => {
    expect(paths("fulfillment", { customerType: "WALK_IN" })).toEqual(["fulfillment"])
  })
})

describe("ขั้นตรวจสอบ", () => {
  it("มีส่วนลดต้องมีเหตุผล", () => {
    expect(paths("review", { discount: "50" })).toEqual(["discountReason"])
    expect(paths("review", { discount: "50", discountReason: "ลูกค้าประจำ" })).toEqual([])
    expect(paths("review", { discount: "0" })).toEqual([])
  })

  it("ส่วนลดเท่าราคารายการได้ แต่เกินไม่ได้", () => {
    const reason = { discountReason: "แถม" }
    expect(paths("review", { discount: "2100.50", ...reason })).toEqual([])
    expect(paths("review", { discount: "2100.51", ...reason })).toEqual(["discount"])
    expect(paths("review", { discount: "ฟรี", ...reason })).toEqual(["discount"])
  })
})

describe("รับเงินพร้อมสร้างออเดอร์", () => {
  // ยอดรวม 2,160.50 มัดจำขั้นต่ำ 1,080.25
  const issues = (override: Partial<OrderFormValues>, canReceiveLess = false) =>
    getStepIssues("review", validValues(override), NOW, { canReceiveLess }).map(({ path }) => path)

  it("ต้องเลือกเอง และเลือกยังไม่ชำระได้โดยค่าที่เคยกรอกไม่ขวาง", () => {
    expect(issues({ paymentChoice: "" })).toEqual(["paymentChoice"])
    expect(issues({ paymentChoice: "NONE", depositAmount: "x" })).toEqual([])
  })

  it("เต็มจำนวนต้องมีวิธีชำระ และเงินโอนต้องมีสลิป", () => {
    expect(issues({ paymentChoice: "FULL" })).toEqual(["paymentMethod"])
    expect(issues({ paymentChoice: "FULL", paymentMethod: "TRANSFER" })).toEqual(["paymentSlip"])
    expect(issues({ paymentChoice: "FULL", paymentMethod: "CASH" })).toEqual([])
  })

  it("มัดจำต่ำกว่าขั้นต่ำต้องเป็นผู้จัดการและมีเหตุผล", () => {
    const deposit = { paymentChoice: "DEPOSIT", paymentMethod: "CASH" } as const
    expect(issues(deposit)).toEqual([])
    expect(issues({ ...deposit, depositAmount: "1080.24" })).toEqual(["depositAmount"])
    expect(issues({ ...deposit, depositAmount: "1080.24" }, true)).toEqual(["paymentReason"])
    expect(issues({ ...deposit, depositAmount: "2160.51" }, true)).toEqual(["depositAmount"])
  })

  it("ส่วนลดผิดอยู่ ยังไม่ตรวจยอดเงิน และยอดรวม 0 รับเงินไม่ได้", () => {
    const full = { paymentChoice: "FULL", paymentMethod: "CASH", discountReason: "แถม" } as const
    expect(issues({ ...full, discount: "9999" })).toEqual(["discount"])
    expect(issues({ ...full, discount: "2100.50", deliveryFee: "0" })).toEqual(["paymentChoice"])
  })
})

describe("getNextStep", () => {
  it("ครั้งแรกไปทีละขั้น", () => {
    expect(getNextStep("customer", validValues(), NOW, false)).toBe("items")
  })

  it("เคยถึงขั้นตรวจสอบแล้ว กลับไปตรวจสอบเลย เว้นแต่ขั้นอื่นใช้ไม่ได้แล้ว", () => {
    expect(getNextStep("customer", validValues(), NOW, true)).toBe("review")
    expect(getNextStep("customer", validValues({ fulfillment: "" }), NOW, true)).toBe("fulfillment")
  })
})

describe("customCakeSchema", () => {
  const cake = { name: "เค้ก", details: "", cakeMessage: "", unitPrice: "1200", quantity: "1" }
  const errorPaths = (override: object) =>
    customCakeSchema
      .safeParse({ ...cake, images: [], ...override })
      .error?.issues.map((i) => i.path[0])

  it("ต้องมีชื่อ ราคา และจำนวน", () => {
    expect(errorPaths({})).toBeUndefined()
    expect(errorPaths({ name: " ", unitPrice: "", quantity: "0" })).toEqual([
      "name",
      "unitPrice",
      "quantity",
    ])
  })

  it("ความยาวไม่เกินที่ API รับ", () => {
    expect(
      errorPaths({
        name: "ก".repeat(201),
        details: "ก".repeat(1001),
        cakeMessage: "ก".repeat(201),
      }),
    ).toEqual(["name", "details", "cakeMessage"])
  })
})

describe("ฟอร์มแสดงข้อความตามขั้น", () => {
  const triggerStep = async (step: OrderStepId, values: OrderFormValues) => {
    const form = createFormControl<OrderFormValues>({
      resolver: orderFormResolver,
      defaultValues: values,
    })
    await form.trigger([...STEP_FIELDS[step]])
    return (path: Parameters<typeof form.getFieldState>[0]) =>
      form.getFieldState(path).error?.message
  }

  it("ขั้นอื่นที่ยังไม่ถึงไม่ขึ้นข้อความ", async () => {
    const messageOf = await triggerStep("customer", getInitialValues())
    expect(messageOf("customerId")).toBeDefined()
    expect(messageOf("channel")).toBeDefined()
    expect(messageOf("dueDay")).toBeUndefined()
  })

  it("ข้อความของแต่ละรายการอยู่ที่รายการนั้น", async () => {
    const items = [customItem(), skuItem({ quantity: "" })]
    const messageOf = await triggerStep("items", validValues({ items }))
    expect(messageOf("items.0.quantity")).toBeUndefined()
    expect(messageOf("items.1.quantity")).toBeDefined()
  })
})
