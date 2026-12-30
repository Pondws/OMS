// ค่าเหล่านี้เปลี่ยนวิธีแสดง แต่ไม่ได้ซ่อนรายการ
const VIEW_KEYS = ["page", "limit", "dateType"]

const filterEntries = (defaultValues: object) =>
  Object.entries(defaultValues).filter(([key]) => !VIEW_KEYS.includes(key))

export const hasActiveFilters = (defaultValues: object, values: Record<string, unknown>) =>
  filterEntries(defaultValues).some(([key, initial]) => values[key] !== initial)

/** ค่าใน URL ที่ไม่มีในตัวเลือกได้ค่าว่าง */
export const oneOf = (options: { value: string }[], value: string) =>
  options.some((option) => option.value === value) ? value : ""

export const clearedFilters = (defaultValues: object): Record<string, unknown> =>
  Object.fromEntries(filterEntries(defaultValues))
