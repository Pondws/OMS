// ลิงก์ของไฟล์ส่วนตัวจาก API มีอายุ 10 นาที
export const SIGNED_LINK_REFETCH_MS = 8 * 60_000
const LINK_OLD_MS = 9 * 60_000

/** รูปที่เสียทั้งที่ลิงก์ยังใหม่ โหลดอีกครั้งก็ไม่ช่วย และจะวนไม่จบ */
export const isImageLinkOld = (loadedAt: number, now: number) => now - loadedAt > LINK_OLD_MS
