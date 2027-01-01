import { canReuseLinks, reuseLinks } from "@/lib/signed-link"

import type { ProductionType } from "./production.types"

/**
 * API สร้างลิงก์รูปใหม่ทุกครั้ง ถ้าใช้ตามนั้นรูปจะโหลดใหม่ทุก 30 วินาที
 * จึงใช้ลิงก์เดิมของรูปเดิมไปจนใกล้หมดอายุ แล้วเปลี่ยนพร้อมกันทั้งใบ
 */
export const keepImageLinks = (
  previous: ProductionType.LoadedTicket | null | undefined,
  ticket: ProductionType.Ticket,
  now: number,
): ProductionType.LoadedTicket => {
  if (!previous || !canReuseLinks(previous.linksLoadedAt, now)) {
    return { ticket, linksLoadedAt: now }
  }

  const saved = new Map(
    previous.ticket.items.flatMap(({ images }) => images.map((image) => [image.path, image])),
  )
  const items = ticket.items.map((item) => ({
    ...item,
    images: item.images.map((image) => reuseLinks(saved.get(image.path), image)),
  }))
  return { ticket: { ...ticket, items }, linksLoadedAt: previous.linksLoadedAt }
}
