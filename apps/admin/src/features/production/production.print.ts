const MM_PER_PX = 25.4 / 96

/** ขอบและระยะบรรทัดตอนพิมพ์ปัดเศษต่างจากบนจอได้เล็กน้อย ถ้าไม่เผื่อ จะมีหน้าเปล่าตามมา */
const SPARE_MM = 2

/** ถ้ายาวไม่เกินกว้าง (80 มม.) เบราว์เซอร์จะถือเป็นกระดาษแนวนอนและหมุนใบงาน */
const MIN_HEIGHT_MM = 81

export const getPageHeight = (contentPx: number) => {
  // ตัดเศษจากการคำนวณทศนิยมก่อน ไม่งั้น 150 มม. พอดีจะถูกปัดเป็น 151
  const contentMm = Number((contentPx * MM_PER_PX).toFixed(2))
  return Math.max(MIN_HEIGHT_MM, Math.ceil(contentMm) + SPARE_MM)
}

/** กระดาษม้วนไม่มีค่าความยาวอัตโนมัติใน CSS จึงต้องวัดเนื้อหาแล้วระบุเอง */
export const getPageCss = (contentPx: number) =>
  `@page { size: 80mm ${getPageHeight(contentPx)}mm; margin: 0 }`
