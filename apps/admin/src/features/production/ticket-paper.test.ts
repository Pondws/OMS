import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { ticket } from "./production.fixtures"
import type { ProductionType } from "./production.types"
import { TicketPaper } from "./ticket-paper"

const NO_ALLERGY = "ไม่ได้แจ้งแพ้อาหาร"
const PRINTED_AT = Date.parse("2026-12-19T17:05:00.000Z")

const render = (changes: Partial<ProductionType.Ticket> = {}) =>
  renderToStaticMarkup(
    createElement(TicketPaper, { ticket: { ...ticket, ...changes }, printedAt: PRINTED_AT }),
  )

describe("แพ้อาหาร", () => {
  it("พิมพ์ทั้งที่มาจากลูกค้าและที่แจ้งในออเดอร์", () => {
    const html = render({ customerAllergies: "ถั่วลิสง", allergyNote: "คนรับแพ้นมวัว" })
    expect(html).toContain("ถั่วลิสง")
    expect(html).toContain("คนรับแพ้นมวัว")
    expect(html).not.toContain(NO_ALLERGY)
  })

  it.each([
    { customerAllergies: "ถั่วลิสง", allergyNote: null },
    { customerAllergies: null, allergyNote: "ถั่วลิสง" },
  ])("มีที่เดียวก็ไม่บอกว่าไม่ได้แจ้ง %o", (allergies) => {
    const html = render(allergies)
    expect(html).toContain("ถั่วลิสง")
    expect(html).not.toContain(NO_ALLERGY)
  })

  it("ไม่มีข้อมูลต้องพิมพ์บอก ไม่ปล่อยว่าง", () => {
    expect(render({ customerAllergies: null, allergyNote: null })).toContain(NO_ALLERGY)
  })
})

describe("รูปตัวอย่าง", () => {
  it("บอกจำนวนให้ไปดูในระบบ และไม่พิมพ์รูป", () => {
    const html = render({ imageCount: 2 })
    expect(html).toContain("มีรูปตัวอย่าง 2 รูป ดูในระบบ")
    expect(html).not.toContain("<img")
  })

  it("ไม่มีรูปไม่ต้องบอก", () => {
    expect(render({ imageCount: 0 })).not.toContain("รูปตัวอย่าง")
  })
})

it("เวลารับเป็นวันที่เต็มตามเวลาไทย เพราะกระดาษอยู่ข้ามวันได้", () => {
  const html = render({ dueAt: "2026-12-19T18:30:00.000Z" })
  expect(html).toContain("01:30")
  expect(html).toContain("20/12/2026")
  expect(html).not.toMatch(/วันนี้|พรุ่งนี้|เมื่อวาน/)
})

it("เรียงตามลำดับที่ครัวใช้", () => {
  const html = render({ instructions: "แยกเทียนใส่ถุง" })
  const parts = [
    "#1042",
    "16:00",
    "ถั่ว",
    "เค้กวันเกิด",
    "1 ชิ้น",
    "สุขสันต์วันเกิด",
    "2 ปอนด์ สีชมพู",
    "แยกเทียนใส่ถุง",
    "พิมพ์เมื่อ 20/12/2026 00:05",
    "ตรวจข้อมูลล่าสุดในระบบก่อนทำ",
  ]
  const positions = parts.map((part) => html.indexOf(part))
  expect(positions).not.toContain(-1)
  expect(positions).toEqual([...positions].sort((a, b) => a - b))
})

it("สินค้าหน้าร้านบอกตัวเลือกและจำนวน", () => {
  const html = render({
    items: [
      {
        type: "SKU",
        name: "คุกกี้เนย",
        variantLabel: "กล่องเล็ก",
        quantity: 12,
        cakeMessage: null,
        components: [],
        details: null,
        images: [],
      },
    ],
  })
  expect(html).toContain("กล่องเล็ก")
  expect(html).toContain("12 ชิ้น")
  expect(html).not.toContain("ข้อความบนเค้ก")
})
