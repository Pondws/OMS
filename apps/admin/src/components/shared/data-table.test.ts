import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import type { Sort } from "@/lib/list-sort"

import { DataTable, type DataTableProps } from "./data-table"
import { NUMBER_COLUMN } from "./data-table-columns"

type Row = { name: string }

const render = (props: Partial<DataTableProps<Row>>) =>
  renderToStaticMarkup(
    createElement(DataTable<Row>, {
      columns: [
        { id: "name", header: "ชื่อ", cell: ({ row }) => row.original.name },
        { id: "total", header: "ยอดรวม", meta: NUMBER_COLUMN, cell: () => "100" },
      ],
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

describe("หัวคอลัมน์ที่เรียงได้", () => {
  const sortBy = (...value: Sort[]) =>
    render({ sort: { keys: ["name", "total"], value, onChange: () => {} } })
  const headsOf = (html: string) => html.match(/<th[ >].*?<\/th>/g) ?? []

  it("เรียงคอลัมน์เดียว บอกทิศด้วย aria-sort และไม่มีเลขลำดับ", () => {
    const [name, total] = headsOf(sortBy({ sortBy: "total", sortDir: "desc" }))
    expect(name).not.toContain("aria-sort")
    expect(total).toContain('aria-sort="descending"')
    expect(total).not.toContain("ลำดับที่")
  })

  it("เรียงหลายคอลัมน์ บอกลำดับและทิศทุกคอลัมน์ แต่ aria-sort อยู่ที่คอลัมน์แรกเท่านั้น", () => {
    const [name, total] = headsOf(
      sortBy({ sortBy: "total", sortDir: "asc" }, { sortBy: "name", sortDir: "desc" }),
    )
    expect(total).toContain('aria-sort="ascending"')
    expect(total).toContain("ลำดับที่ 1 น้อยไปมาก")
    expect(name).not.toContain("aria-sort")
    expect(name).toContain("ลำดับที่ 2 มากไปน้อย")
  })

  it("ไอคอนอยู่หลังชื่อทุกคอลัมน์ รวมคอลัมน์ตัวเลขที่ชิดขวา", () => {
    const heads = headsOf(sortBy())
    expect(heads).toHaveLength(2)
    for (const head of heads) {
      expect(head).toMatch(/(ชื่อ|ยอดรวม).*<svg/)
      expect(head).not.toContain("flex-row-reverse")
      expect(head).toContain("กด Shift ค้างแล้วคลิก เพื่อเรียงเพิ่ม")
    }
  })
})
