import { describe, expect, it } from "vitest"

import { address, validValues } from "./order-form.fixtures"
import {
  chooseCustomer,
  chooseCustomerType,
  getAddressOptions,
  getCurrentAddress,
} from "./order-form.values"

describe("เปลี่ยนลูกค้า", () => {
  it("ที่อยู่ของคนเดิมต้องไม่ติดไปกับคนใหม่ ส่วนค่าอื่นอยู่ครบ", () => {
    const values = validValues()
    expect(chooseCustomer(values, "customer-2")).toEqual({
      ...values,
      customerId: "customer-2",
      address: null,
    })
  })

  it("เลือกคนเดิมซ้ำ ที่อยู่ยังอยู่", () => {
    expect(chooseCustomer(validValues(), "customer-1")).toEqual(validValues())
  })

  it("เปลี่ยนเป็นลูกค้าหน้าร้านแล้วจัดส่งไม่ได้ ต้องเลือกวิธีรับใหม่ แต่ค่าที่กรอกไว้ยังอยู่", () => {
    const walkIn = chooseCustomerType(validValues(), "WALK_IN")
    expect(walkIn).toEqual({ ...validValues(), customerType: "WALK_IN", fulfillment: "" })
    expect(chooseCustomerType(walkIn, "CUSTOMER")).toMatchObject({
      customerId: "customer-1",
      address,
    })
  })

  it("รับที่ร้านอยู่แล้ว เปลี่ยนเป็นลูกค้าหน้าร้านไม่ต้องเลือกใหม่", () => {
    const pickup = validValues({ fulfillment: "PICKUP" })
    expect(chooseCustomerType(pickup, "WALK_IN").fulfillment).toBe("PICKUP")
  })
})

describe("ที่อยู่ที่แสดงกับที่ส่งต้องเป็นอันเดียวกัน", () => {
  it("ที่อยู่ถูกแก้หลังเลือก ใช้ของล่าสุด", () => {
    const latest = { ...address, address: "2 ถนนสุขุมวิท" }
    expect(getCurrentAddress([latest], address)).toBe(latest)
    expect(getAddressOptions([latest], address)).toEqual([latest])
  })

  it("ที่อยู่ถูกลบหลังเลือก ยังแสดงและใช้อันที่เลือกไว้", () => {
    expect(getCurrentAddress([], address)).toBe(address)
    expect(getAddressOptions([], address)).toEqual([address])
  })

  it("ยังไม่ได้เลือก", () => {
    expect(getCurrentAddress([address], null)).toBeNull()
  })
})
