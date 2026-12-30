/** โหลดใหม่ไม่ได้ ข้อมูลที่แสดงอยู่จึงอาจไม่ใช่ล่าสุด */
export const isShowingOldData = ({
  isRefetchError,
  isPaused,
}: {
  isRefetchError: boolean
  isPaused: boolean
}) => isRefetchError || isPaused
