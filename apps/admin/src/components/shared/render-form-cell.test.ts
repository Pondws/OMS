import { createElement, type ReactElement } from "react"
import { expect, it } from "vitest"

import { renderFormCell } from "./render-form-cell"

const toCell = (cell: unknown) => ({
  column: { columnDef: { cell } },
  getContext: () => ({ row: { index: 2 } }),
})
type Info = { row: { index: number } }
/** คืนฟังก์ชันตัวใหม่ทุกครั้ง เหมือนตอนตารางสร้างคอลัมน์ใหม่ */
const createColumn = () => {
  const cell = ({ row }: Info) => createElement("input", { "aria-label": `แถว ${row.index}` })
  return cell
}

it("สร้างคอลัมน์ใหม่แล้วชนิดของ element คงเดิม ช่องที่กำลังพิมพ์จึงไม่ถูกสร้างใหม่", () => {
  const [before, after] = [createColumn(), createColumn()].map(
    (cell) => renderFormCell(toCell(cell)) as ReactElement<{ "aria-label": string }>,
  )

  expect(before.type).toBe("input")
  expect(after.type).toBe(before.type)
  expect(after.props["aria-label"]).toBe("แถว 2")
})

it("ใช้ข้อความของคอลัมน์ได้ตรง ๆ", () => {
  expect(renderFormCell(toCell("–"))).toBe("–")
})
