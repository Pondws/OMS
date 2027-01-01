// ลิงก์ของไฟล์ส่วนตัวจาก API มีอายุ 10 นาที
export const SIGNED_LINK_REFETCH_MS = 8 * 60_000
const LINK_OLD_MS = 9 * 60_000

/** รูปที่เสียทั้งที่ลิงก์ยังใหม่ โหลดอีกครั้งก็ไม่ช่วย และจะวนไม่จบ */
export const isImageLinkOld = (loadedAt: number, now: number) => now - loadedAt > LINK_OLD_MS

/** ใช้ลิงก์ชุดเดิมต่อได้ไหม นับจากลิงก์ที่เก่าที่สุดในชุด */
export const canReuseLinks = (loadedAt: number, now: number) =>
  now - loadedAt < SIGNED_LINK_REFETCH_MS

type Links = { url: string | null; smallUrl: string | null }

const failedUrls = new Set<string>()

/** รูปเปิดไม่ได้ ครั้งหน้าที่โหลดข้อมูลต้องเปลี่ยนลิงก์ ไม่งั้นรูปจะค้างว่าเสียจนลิงก์ใกล้หมดอายุ */
export const markImageFailed = (url: string) => {
  failedUrls.add(url)
}

/** API สร้างลิงก์ใหม่ทุกครั้ง ใช้ลิงก์เดิมของไฟล์เดียวกันต่อ เบราว์เซอร์จึงไม่ดาวน์โหลดรูปซ้ำ */
export const reuseLinks = <T extends Links>(previous: Links | null | undefined, latest: T): T => {
  if (!previous?.url || !previous.smallUrl) return latest
  const { url, smallUrl } = previous
  if (failedUrls.has(url) || failedUrls.has(smallUrl)) return latest
  return { ...latest, url, smallUrl }
}
