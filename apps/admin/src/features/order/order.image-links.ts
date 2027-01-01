import { canReuseLinks, reuseLinks, SIGNED_LINK_REFETCH_MS } from "@/lib/signed-link"

import type { OrderType } from "./order.types"

/** กันโหลดถี่ เมื่อลิงก์ใกล้หมดอายุแล้วโหลดใหม่ไม่สำเร็จติดกัน */
const MIN_REFETCH_MS = 30_000

/**
 * ใช้ลิงก์เดิมของรูปและสลิปเดิมไปจนใกล้หมดอายุ แล้วเปลี่ยนพร้อมกันทั้งออเดอร์
 * ข้อมูลอื่นทั้งหมดรวมถึงการแพ้อาหารเป็นของที่เพิ่งโหลดเสมอ
 */
export const keepOrderLinks = (
  previous: OrderType.LoadedDetail | undefined,
  order: OrderType.Detail,
  now: number,
): OrderType.LoadedDetail => {
  if (!previous || !canReuseLinks(previous.linksLoadedAt, now)) {
    return { ...order, linksLoadedAt: now }
  }

  const images = new Map(
    previous.items.flatMap((item) => item.images.map((image) => [image.path, image])),
  )
  // สลิปไม่มี path แต่รายการเงินเปลี่ยนสลิปไม่ได้
  const slips = new Map(previous.payments.map(({ id, slip }) => [id, slip]))
  return {
    ...order,
    items: order.items.map((item) => ({
      ...item,
      images: item.images.map((image) => reuseLinks(images.get(image.path), image)),
    })),
    payments: order.payments.map((payment) => ({
      ...payment,
      slip: payment.slip && reuseLinks(slips.get(payment.id), payment.slip),
    })),
    linksLoadedAt: previous.linksLoadedAt,
  }
}

/** โหลดใหม่เมื่อลิงก์ครบกำหนด ไม่ใช่นับจากการโหลดครั้งล่าสุด เพราะลิงก์อาจเก่ากว่านั้น */
export const getImageRefetchInterval = (
  order: OrderType.LoadedDetail | undefined,
  dataUpdatedAt: number,
) => {
  const hasFiles =
    order?.items.some(({ images }) => images.length > 0) || order?.payments.some(({ slip }) => slip)
  if (!order || !hasFiles) return false
  const age = Math.max(0, dataUpdatedAt - order.linksLoadedAt)
  return Math.max(MIN_REFETCH_MS, SIGNED_LINK_REFETCH_MS - age)
}
