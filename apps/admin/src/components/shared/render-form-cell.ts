import type { ReactNode } from "react"

type Cell = { column: { columnDef: { cell?: unknown } }; getContext: () => object }

/**
 * เรียก `cell` เป็นฟังก์ชันธรรมดา ไม่ใช้เป็น component แบบ FlexRender
 * เพราะเมื่อสร้างคอลัมน์ใหม่ React จะเห็นเป็น component คนละตัว แล้วสร้างช่องใหม่ทั้งที่กำลังพิมพ์อยู่
 * ใน `cell` จึงเรียก hook ตรง ๆ ไม่ได้
 */
export const renderFormCell = (cell: Cell): ReactNode => {
  const content = cell.column.columnDef.cell
  return typeof content === "function" ? content(cell.getContext()) : (content as ReactNode)
}
