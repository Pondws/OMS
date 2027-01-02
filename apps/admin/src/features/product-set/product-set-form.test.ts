import { createElement } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { AxiosError, type AxiosResponse } from "axios"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"

import { ProductSetForm } from "./product-set-form"

const state = vi.hoisted(() => ({ error: null as unknown, canEdit: true }))

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/hooks/use-me", () => ({ useCan: () => state.canEdit, useMe: () => ({}) }))
vi.mock("./product-set.queries", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useSaveProductSet: () => ({
    error: state.error,
    mutate: vi.fn(),
    reset: vi.fn(),
    isPending: false,
  }),
}))

const render = (id?: string) =>
  renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      createElement(ProductSetForm, { id }),
    ),
  )

const renderAfter = (data: object) => {
  const response = { status: 409, data } as AxiosResponse
  state.error = new AxiosError("failed", undefined, undefined, undefined, response)
  return render("a")
}

it("ข้อมูลเก่า แสดงกล่องให้โหลดข้อมูลล่าสุดพร้อมเหตุผลจาก API", () => {
  const html = renderAfter({ message: "มีคนแก้ไขรายการนี้ไปแล้ว", code: "STALE" })
  expect(html).toContain("มีคนแก้ไขรายการนี้ไปแล้ว")
  expect(html).toContain("โหลดข้อมูลล่าสุด")
})

it("ชื่อซ้ำหรือเปิดขายไม่ได้ ไม่แสดงกล่องนั้น เพราะกดแล้วค่าที่พิมพ์หายโดยไม่ช่วยอะไร", () => {
  expect(renderAfter({ message: "ชื่อนี้ถูกใช้แล้ว" })).not.toContain("โหลดข้อมูลล่าสุด")
})

it("มีปุ่มเพิ่มของทั้งสองแบบเฉพาะคนที่แก้ไขได้", () => {
  state.error = null
  const html = render()
  expect(html).toContain("เพิ่มของตายตัว")
  expect(html).toContain("เพิ่มกลุ่มให้เลือก")

  state.canEdit = false
  const readOnly = render()
  expect(readOnly).not.toContain("เพิ่มของตายตัว")
  expect(readOnly).toContain("คุณมีสิทธิ์ดูอย่างเดียว")
})
