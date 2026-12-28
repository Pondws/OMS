// ค่าเหล่านี้เปลี่ยนวิธีแสดง แต่ไม่ได้ซ่อนรายการ
const VIEW_KEYS = ["page", "limit", "dateType"]

const filterEntries = (defaultValues: object) =>
  Object.entries(defaultValues).filter(([key]) => !VIEW_KEYS.includes(key))

export const hasActiveFilters = (defaultValues: object, values: Record<string, unknown>) =>
  filterEntries(defaultValues).some(([key, initial]) => values[key] !== initial)

export const clearedFilters = (defaultValues: object): Record<string, unknown> =>
  Object.fromEntries(filterEntries(defaultValues))
