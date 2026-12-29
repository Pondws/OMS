import { describe, expect, it } from "vitest"

import { TAG_TEXT_COLOR } from "@/components/shared/tag-badge"

import { TAG_COLOR_VALUES } from "./product-tag.colors"
import { productTagFormSchema } from "./product-tag.schema"

const values = { name: "ก", status: "ACTIVE", color: "#ECEBE7", description: "" }
const parse = (override: Record<string, unknown>) =>
  productTagFormSchema.safeParse({ ...values, ...override })
const parseName = (name: string) => parse({ name })
const errorOf = (name: string) => parseName(name).error?.issues.map((issue) => issue.message)

describe("productTagFormSchema", () => {
  it.each(["", "   "])("ชื่อ %j ต้องเตือนให้กรอก", (name) => {
    expect(errorOf(name)).toEqual(["กรุณากรอกชื่อแท็กสินค้า"])
  })

  it("ชื่อยาวได้ไม่เกิน 100 ตัวตาม API", () => {
    expect(parseName("ก".repeat(100)).success).toBe(true)
    expect(errorOf("ก".repeat(101))).toEqual(["ชื่อยาวได้ไม่เกิน 100 ตัวอักษร"])
  })

  it("ตัดช่องว่างหัวท้ายของชื่อ", () => {
    expect(parseName(" ก ").data?.name).toBe("ก")
  })
})

describe("สีและคำอธิบายแท็ก", () => {
  it("คำอธิบายยาวได้ไม่เกิน 120 ตัวตาม API และเว้นว่างได้", () => {
    expect(parse({ description: "ก".repeat(120) }).success).toBe(true)
    expect(parse({ description: "ก".repeat(121) }).error?.issues[0].message).toBe(
      "คำอธิบายยาวได้ไม่เกิน 120 ตัวอักษร",
    )
    expect(parse({ description: "  " }).data?.description).toBe("")
  })

  it("รับเฉพาะ 8 สี", () => {
    expect(TAG_COLOR_VALUES).toHaveLength(8)
    for (const color of TAG_COLOR_VALUES) expect(parse({ color }).success).toBe(true)
    expect(parse({ color: "#000000" }).success).toBe(false)
  })

  // สูตร relative luminance และ contrast ratio ของ WCAG 2
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((start) => {
      const channel = parseInt(hex.slice(start, start + 2), 16) / 255
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  it.each(TAG_COLOR_VALUES)("ตัวอักษรบนสี %s ต่างกันอย่างน้อย 4.5:1", (color) => {
    const ratio = (luminance(color) + 0.05) / (luminance(TAG_TEXT_COLOR) + 0.05)
    expect(ratio).toBeGreaterThanOrEqual(4.5)
  })
})
