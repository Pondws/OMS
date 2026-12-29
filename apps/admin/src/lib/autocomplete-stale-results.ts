type State = {
  search: string
  debouncedSearch: string
  /** query ยังคืนผลของคำค้นก่อนหน้า */
  isPrevious: boolean
}

/** รายการที่แสดงอยู่ไม่ใช่ผลของข้อความในช่องตอนนี้ */
export const hasStaleResults = ({ search, debouncedSearch, isPrevious }: State) =>
  search !== debouncedSearch || isPrevious
