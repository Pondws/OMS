import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"

import { DataTable, type DataTableProps } from "./data-table"

type Row = { name: string }

const render = (props: Partial<DataTableProps<Row>>) =>
  renderToStaticMarkup(
    createElement(DataTable<Row>, {
      columns: [{ id: "name", header: "ชื่อ", cell: ({ row }) => row.original.name }],
      data: [{ name: "เค้ก" }],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
      onPageChange: () => {},
      onLimitChange: () => {},
      ...props,
    }),
  )

const NOTICE = "โหลดข้อมูลล่าสุดไม่สำเร็จ"

it("โหลดใหม่ไม่ได้ บอกว่าแถวที่แสดงอาจไม่ใช่ล่าสุด", () => {
  const html = render({ isOldData: true })
  expect(html).toContain(NOTICE)
  expect(html).toContain("อาจไม่ใช่ล่าสุด")
  expect(html).toContain("เค้ก")
})

it("แถวยังเป็นของตัวกรองก่อนหน้า ต้องบอกให้รู้", () => {
  expect(render({ isOldData: true, isPlaceholderData: true })).toContain("ตัวกรอง หรือการเรียงก่อนหน้า")
})

it("โหลดเบื้องหลังตามปกติหรือเปลี่ยนตัวกรอง ไม่เตือน", () => {
  expect(render({ isLoading: true })).not.toContain(NOTICE)
  expect(render({ isLoading: true, isPlaceholderData: true })).not.toContain(NOTICE)
})

it("ไม่มีแถวและตารางแสดง error อยู่แล้ว ไม่เตือนซ้ำ", () => {
  const empty = { data: [], total: 0, totalPages: 0, isOldData: true }
  expect(render({ ...empty, isError: true })).not.toContain(NOTICE)
  expect(render(empty)).toContain(NOTICE)
})
