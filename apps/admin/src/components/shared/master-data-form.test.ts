import { createElement, type ComponentProps } from "react"
import { AxiosError, type AxiosResponse } from "axios"
import { renderToStaticMarkup } from "react-dom/server"
import { useForm } from "react-hook-form"
import { expect, it, vi } from "vitest"

import { defineModule } from "@/lib/define-module"
import type { Status } from "@/types/status-type"

import { MasterDataForm } from "./master-data-form"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/hooks/use-me", () => ({ useCan: () => true, useMe: () => ({}) }))

const config = defineModule("แท็ก", { key: "tag", path: "/tags", feature: "product" })
const values: { status: Status } = { status: "ACTIVE" }

function Form({ error }: { error: Error }) {
  const props: ComponentProps<typeof MasterDataForm<typeof values>> = {
    id: "a",
    config,
    title: "ข้อมูลแท็ก",
    form: useForm({ defaultValues: values }),
    detail: { data: values, error: null, isFetching: false, refetch: vi.fn() },
    save: { mutate: vi.fn(), reset: vi.fn(), isPending: false, isSuccess: false, error },
    children: null,
  }
  return createElement(MasterDataForm<typeof values>, props)
}

const renderAfter = (data: object) => {
  const response = { status: 409, data } as AxiosResponse
  const error = new AxiosError("failed", undefined, undefined, undefined, response)
  return renderToStaticMarkup(createElement(Form, { error }))
}

it("ข้อมูลเก่า แสดงกล่องให้โหลดข้อมูลล่าสุดพร้อมเหตุผลจาก API", () => {
  const html = renderAfter({ message: "มีคนแก้ไขรายการนี้ไปแล้ว", code: "STALE" })
  expect(html).toContain("มีคนแก้ไขรายการนี้ไปแล้ว")
  expect(html).toContain("โหลดข้อมูลล่าสุด")
})

it("ค่าซ้ำ ไม่แสดงกล่องนั้น เพราะกดแล้วค่าที่พิมพ์หายโดยไม่ช่วยอะไร", () => {
  expect(renderAfter({ message: "ชื่อนี้ถูกใช้แล้ว" })).not.toContain("โหลดข้อมูลล่าสุด")
})
