import { describe, expect, it } from "vitest"

import { addressFormSchema, customerFormSchema } from "./customer.schema"

const customer = { name: "สมใจ", phone: "0812345678", email: "", allergies: "", note: "" }
const address = {
  label: "",
  recipientName: "สมใจ",
  recipientPhone: "0812345678",
  address: "1 ถนนสุขุมวิท",
  postalCode: "",
}

describe("customerFormSchema", () => {
  it("ตัดขีดและช่องว่างในเบอร์ ช่องที่ไม่บังคับเว้นว่างได้", () => {
    expect(customerFormSchema.parse({ ...customer, phone: " 081-234 5678" })).toEqual(customer)
  })

  it.each([
    [{ name: " " }, "กรุณากรอกชื่อ"],
    [{ phone: "" }, "กรุณากรอกเบอร์โทร"],
    [{ phone: "081-234" }, "เบอร์โทรต้องเป็นตัวเลข 9–10 หลัก"],
    [{ email: "somjai" }, "รูปแบบอีเมลไม่ถูกต้อง"],
    [{ allergies: "ก".repeat(501) }, "ยาวได้ไม่เกิน 500 ตัวอักษร"],
  ])("%o ไม่ผ่าน", (override, message) => {
    const { error } = customerFormSchema.safeParse({ ...customer, ...override })
    expect(error?.issues.map((issue) => issue.message)).toEqual([message])
  })
})

describe("addressFormSchema", () => {
  it.each([
    [{ recipientName: "" }, "กรุณากรอกชื่อผู้รับ"],
    [{ address: " " }, "กรุณากรอกที่อยู่"],
    [{ postalCode: "1011" }, "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก"],
  ])("%o ไม่ผ่าน", (override, message) => {
    const { error } = addressFormSchema.safeParse({ ...address, ...override })
    expect(error?.issues.map((issue) => issue.message)).toEqual([message])
  })

  it("ชื่อที่อยู่และรหัสไปรษณีย์เว้นว่างได้", () => {
    expect(addressFormSchema.parse(address)).toEqual(address)
  })
})
