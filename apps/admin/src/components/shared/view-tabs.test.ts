import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"

import { Tabs, TabsContent } from "@/components/ui/tabs"

import { ViewTabs } from "./view-tabs"

const views = [
  { value: "all", label: "ทั้งหมด", count: 1200 },
  { value: "pending", label: "รอตรวจสลิป" },
]

const html = renderToStaticMarkup(
  createElement(
    Tabs,
    { value: "pending" },
    createElement(ViewTabs, { views }),
    createElement(TabsContent, { value: "pending" }, "รายการ"),
  ),
)
const tabs = [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/g)].map(([, attributes, text]) => ({
  isSelected: attributes.includes('aria-selected="true"'),
  isTab: attributes.includes('role="tab"'),
  text: text.replace(/<[^>]*>/g, " ").trim(),
}))

it("บอกโปรแกรมอ่านหน้าจอว่าเป็นแท็บ และแท็บไหนเลือกอยู่", () => {
  expect(html).toContain('role="tablist"')
  expect(html).toMatch(/role="tabpanel"[^>]*>รายการ</)
  expect(tabs.map(({ isTab, isSelected }) => [isTab, isSelected])).toEqual([
    [true, false],
    [true, true],
  ])
})

it("แสดงจำนวนเฉพาะแท็บที่มี", () => {
  expect(tabs.map(({ text }) => text)).toEqual(["ทั้งหมด 1,200", "รอตรวจสลิป"])
})
