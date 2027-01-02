import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"

import { listItem, ticket } from "./production.fixtures"
import { TicketCard } from "./ticket-card"
import { TicketItems } from "./ticket-items"
import { TicketPaper } from "./ticket-paper"

const FLAVOURS = Array.from({ length: 10 }, (_, index) => ({
  name: `คุกกี้รส ${index + 1}`,
  variantLabel: index === 0 ? "ชิ้นเล็ก" : null,
  quantity: index === 0 ? 4 : 1,
}))

const setItem = (quantity: number) => ({
  type: "SET" as const,
  name: "เซ็ตปีใหม่",
  variantLabel: null,
  quantity,
  cakeMessage: null,
  components: FLAVOURS,
  details: null,
  images: [],
})

const textOf = (element: React.ReactElement) =>
  renderToStaticMarkup(element)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")

const screen = (quantity: number) =>
  textOf(
    createElement(TicketItems, {
      ticket: { items: [setItem(quantity)], instructions: null },
      onImageError: () => {},
    }),
  )
const paper = (quantity: number) =>
  textOf(
    createElement(TicketPaper, { ticket: { ...ticket, items: [setItem(quantity)] }, printedAt: 0 }),
  )

it.each([
  ["จอ", screen],
  ["กระดาษ", paper],
])("%sบอกจำนวนเซ็ต และจำนวนที่ต้องเตรียมครบทั้ง 10 รส", (_name, render) => {
  const text = render(2)
  expect(text).toContain("2 เซ็ต")
  expect(text).toContain("คุกกี้รส 1 (ชิ้นเล็ก) 8 ชิ้น (เซ็ตละ 4)")
  for (const { name } of FLAVOURS.slice(1)) expect(text).toContain(`${name} 2 ชิ้น (เซ็ตละ 1)`)
})

it("เซ็ตเดียวไม่ต้องบอกจำนวนต่อเซ็ต", () => {
  expect(paper(1)).toContain("คุกกี้รส 1 (ชิ้นเล็ก) 4 ชิ้น คุกกี้รส 2")
  expect(paper(1)).not.toContain("เซ็ตละ")
})

it("การ์ดแสดงของในเซ็ต 5 อย่างแรก และบอกว่ามีอีกเท่าไร", () => {
  const text = textOf(createElement(TicketCard, { ticket: { ...listItem, items: [setItem(2)] } }))
  expect(text).toContain("2 เซ็ต × เซ็ตปีใหม่")
  expect(text).toContain("คุกกี้รส 1 (ชิ้นเล็ก) 8 ชิ้น (เซ็ตละ 4)")
  expect(text).toContain("และอีก 5 อย่าง ดูในใบงาน")
  expect(text).not.toContain("คุกกี้รส 6")
})
