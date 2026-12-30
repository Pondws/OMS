"use client"

import { createContext, useContext, type ReactNode } from "react"

import type { ReferenceImage } from "./order-form.values"
import type { OrderType } from "./order.types"

type Link = OrderType.Item["images"][number]

const ImageLinks = createContext<Link[]>([])

/** `orders` เรียงจากใหม่ไปเก่า ลิงก์ของรูปเดียวกันใช้อันแรกที่เจอ */
export function OrderImageLinks({
  orders,
  children,
}: {
  orders: OrderType.Detail[]
  children: ReactNode
}) {
  const links = orders.flatMap(({ items }) => items.flatMap(({ images }) => images))
  return <ImageLinks value={links}>{children}</ImageLinks>
}

/** ลิงก์ที่ใช้ได้ตอนนี้ของรูปในฟอร์ม */
export function useImageLinks() {
  const links = useContext(ImageLinks)
  return ({ path, url }: ReferenceImage) => {
    if (url) return { path, url, smallUrl: null }
    const found = links.find((link) => link.path === path)
    return { path, url: found?.url ?? null, smallUrl: found?.smallUrl ?? null }
  }
}
