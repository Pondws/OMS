type State = { isLoading: boolean; isError: boolean; emptyText: string }

/** โหลดไม่สำเร็จต้องไม่แสดงเหมือนไม่มีข้อมูล ไม่งั้นผู้ใช้เข้าใจว่ายังไม่มีรายการ */
export const getAutocompleteEmptyText = ({ isLoading, isError, emptyText }: State) => {
  if (isLoading) return "กำลังค้นหา..."
  return isError ? "โหลดรายการไม่สำเร็จ" : emptyText
}
