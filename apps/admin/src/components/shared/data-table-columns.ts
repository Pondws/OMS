import type { DataTableColumnMeta } from "./data-table-features"

// max-w-0 ทำให้ชื่อยาวไม่ดันตาราง ส่วนหัวคอลัมน์ไม่ใส่ เพื่อให้คอลัมน์ไม่แคบกว่าหัว
export const NAME_COLUMN: DataTableColumnMeta = {
  className: "w-full",
  cellClassName: "max-w-0 truncate font-medium",
}

export const NUMBER_COLUMN: DataTableColumnMeta = {
  className: "text-right tabular-nums",
  isRightAligned: true,
}

export const DATE_COLUMN: DataTableColumnMeta = { className: "max-lg:hidden" }
