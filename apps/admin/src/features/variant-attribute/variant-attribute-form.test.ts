import { createElement } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { AxiosError, type AxiosResponse } from "axios"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"

import { VariantAttributeForm } from "./variant-attribute-form"

const save = vi.hoisted(() => ({ error: null as unknown }))

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/hooks/use-me", () => ({ useCan: () => true, useMe: () => ({}) }))
vi.mock("./variant-attribute.queries", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useSaveVariantAttribute: () => ({ ...save, mutate: vi.fn(), reset: vi.fn(), isPending: false }),
}))

const renderAfter = (data: object) => {
  const response = { status: 409, data } as AxiosResponse
  save.error = new AxiosError("failed", undefined, undefined, undefined, response)
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      createElement(VariantAttributeForm, { id: "a" }),
    ),
  )
}

it("ข้อมูลเก่า แสดงกล่องให้โหลดข้อมูลล่าสุดพร้อมเหตุผลจาก API", () => {
  const html = renderAfter({ message: "มีคนแก้ไขรายการนี้ไปแล้ว", code: "STALE" })
  expect(html).toContain("มีคนแก้ไขรายการนี้ไปแล้ว")
  expect(html).toContain("โหลดข้อมูลล่าสุด")
})

it("ค่าซ้ำ ไม่แสดงกล่องนั้น เพราะกดแล้วค่าที่พิมพ์หายโดยไม่ช่วยอะไร", () => {
  expect(renderAfter({ message: "ชื่อนี้ถูกใช้แล้ว" })).not.toContain("โหลดข้อมูลล่าสุด")
})
