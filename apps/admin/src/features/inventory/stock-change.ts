/** ยอดที่ผู้ใช้เห็นตอนเปิดแผงหรือหลังบันทึกครั้งล่าสุด ใช้เทียบว่ายอดเปลี่ยนเองหรือไม่ */
export type SeenStock = {
  stock: number
  /** โหลดครั้งแรกหลังเปิดแผงเสร็จแล้ว */
  isLoaded: boolean
}

/** ยอดใน cache อาจเก่าตั้งแต่ก่อนเปิดแผง การโหลดครั้งแรกจึงไม่นับว่ายอดเปลี่ยน ถ้ายังไม่ได้กรอก */
export function seeFirstLoad(
  seen: SeenStock,
  latestStock: number,
  { isLoaded, hasTyped }: { isLoaded: boolean; hasTyped: boolean },
): SeenStock {
  if (seen.isLoaded || !isLoaded) return seen
  return { stock: hasTyped ? seen.stock : latestStock, isLoaded: true }
}
