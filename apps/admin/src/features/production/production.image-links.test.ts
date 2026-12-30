import { describe, expect, it } from "vitest"

import { isImageLinkOld, SIGNED_LINK_REFETCH_MS } from "@/lib/signed-link"

import { listItem, ticket } from "./production.fixtures"
import { keepImageLinks } from "./production.image-links"
import { PRODUCTION_REFETCH_MS } from "./production.queries"

const image = (path: string, url: string | null) => ({ path, url, smallUrl: url && `${url}-sm` })
const withImages = (...images: ReturnType<typeof image>[]) => ({
  ...ticket,
  items: [{ ...listItem.items[0], details: null, images }],
})
const linksOf = ({ ticket: { items } }: ReturnType<typeof keepImageLinks>) =>
  items.flatMap(({ images }) => images.map(({ url }) => url))

const first = keepImageLinks(undefined, withImages(image("a", "old-a")), 0)

describe("keepImageLinks", () => {
  it("โหลดใหม่ก่อนลิงก์ใกล้หมดอายุ ใช้ลิงก์เดิม รูปจึงไม่โหลดซ้ำ", () => {
    const next = keepImageLinks(first, withImages(image("a", "new-a")), PRODUCTION_REFETCH_MS)
    expect(linksOf(next)).toEqual(["old-a"])
    expect(next.linksLoadedAt).toBe(0)
  })

  it("เปลี่ยนทั้งชุดก่อนลิงก์หมดอายุ แม้โหลดใหม่เป็นรอบ", () => {
    const at = SIGNED_LINK_REFETCH_MS + PRODUCTION_REFETCH_MS - 1
    const next = keepImageLinks(first, withImages(image("a", "new-a")), at)
    expect(linksOf(next)).toEqual(["new-a"])
    expect(next.linksLoadedAt).toBe(at)
    expect(isImageLinkOld(0, at)).toBe(false)
  })

  it("รูปที่เพิ่มมาใช้ลิงก์ใหม่ และรูปที่ถูกลบไม่กลับมา", () => {
    const next = keepImageLinks(first, withImages(image("b", "new-b")), 1_000)
    expect(linksOf(next)).toEqual(["new-b"])
  })

  it("ครั้งก่อนสร้างลิงก์ไม่ได้ ใช้ลิงก์ที่เพิ่งได้ทันที", () => {
    const broken = keepImageLinks(undefined, withImages(image("a", null)), 0)
    const next = keepImageLinks(broken, withImages(image("a", "new-a")), 1_000)
    expect(linksOf(next)).toEqual(["new-a"])
  })

  it("สร้างลิงก์ใหม่ไม่ได้ชั่วคราว ยังใช้ลิงก์เดิมที่ไม่หมดอายุ", () => {
    const next = keepImageLinks(first, withImages(image("a", null)), 1_000)
    expect(linksOf(next)).toEqual(["old-a"])
  })

  it("ข้อมูลอื่นเป็นของใหม่เสมอ", () => {
    const next = keepImageLinks(first, { ...withImages(), customerAllergies: "นม" }, 1_000)
    expect(next.ticket.customerAllergies).toBe("นม")
  })
})
