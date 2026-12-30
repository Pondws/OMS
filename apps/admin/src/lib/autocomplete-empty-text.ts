type State = {
  isLoading: boolean
  isError: boolean
  emptyText: string
  /** มีเมื่อพิมพ์ยังไม่ครบ จึงยังไม่ได้ค้นหา */
  minSearchLength?: number
}

/** โหลดไม่สำเร็จต้องไม่แสดงเหมือนไม่มีข้อมูล ไม่งั้นผู้ใช้เข้าใจว่ายังไม่มีรายการ */
export const getAutocompleteEmptyText = ({
  isLoading,
  isError,
  emptyText,
  minSearchLength,
}: State) => {
  if (minSearchLength) return `พิมพ์อย่างน้อย ${minSearchLength} ตัวอักษรเพื่อค้นหา`
  if (isLoading) return "กำลังค้นหา..."
  return isError ? "โหลดรายการไม่สำเร็จ" : emptyText
}
