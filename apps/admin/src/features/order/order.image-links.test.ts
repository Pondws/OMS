import { environmentManager, QueryClient, QueryObserver } from "@tanstack/react-query"
import { afterEach, describe, expect, it, vi } from "vitest"

import { SIGNED_LINK_REFETCH_MS } from "@/lib/signed-link"

import { orderApi } from "./order.api"
import { getImageRefetchInterval, keepOrderLinks } from "./order.image-links"
import { orderQueries } from "./order.queries"
import type { OrderType } from "./order.types"

const MINUTE = 60_000
const LINK_LIFETIME = 10 * MINUTE

const links = (name: string | null) => ({ url: name, smallUrl: name && `${name}-sm` })
/** `name` แทนรอบที่ API สร้างลิงก์ */
const loaded = (name: string | null, { path = "a", slip = true, allergies = "นม" } = {}) =>
  ({
    customer: { allergies },
    items: [{ images: [] }, { images: [{ path, ...links(name) }] }],
    payments: [
      { id: "p", slip: slip ? links(name && `slip-${name}`) : null },
      { id: "cash", slip: null },
    ],
    activities: [],
  }) as unknown as OrderType.Detail
const urlsOf = ({ items, payments }: OrderType.Detail) => [
  ...items.flatMap(({ images }) => images.map(({ url }) => url)),
  ...payments.map(({ slip }) => slip?.url),
]

const first = keepOrderLinks(undefined, loaded("1"), 0)

describe("keepOrderLinks", () => {
  it("รูปและสลิปใช้ลิงก์เดิม แต่การแพ้อาหารเป็นของที่เพิ่งโหลด", () => {
    const next = keepOrderLinks(first, loaded("2", { allergies: "ถั่ว" }), MINUTE)
    expect(urlsOf(next)).toEqual(["1", "slip-1", undefined])
    expect(next.customer?.allergies).toBe("ถั่ว")
    expect(next.linksLoadedAt).toBe(0)
  })

  it("ใกล้หมดอายุแล้วเปลี่ยนทั้งชุด", () => {
    const next = keepOrderLinks(first, loaded("2"), SIGNED_LINK_REFETCH_MS)
    expect(urlsOf(next)).toEqual(["2", "slip-2", undefined])
    expect(next.linksLoadedAt).toBe(SIGNED_LINK_REFETCH_MS)
  })

  it("รูปที่เปลี่ยนหรือถูกลบ และสลิปที่ถูกลบ ไม่กลับมา", () => {
    const next = keepOrderLinks(first, loaded("2", { path: "b", slip: false }), MINUTE)
    expect(urlsOf(next)).toEqual(["2", undefined, undefined])
  })

  it("API สร้างลิงก์ไม่ได้ชั่วคราวใช้ลิงก์เดิม ถ้าครั้งก่อนสร้างไม่ได้ใช้ลิงก์ใหม่ทันที", () => {
    expect(urlsOf(keepOrderLinks(first, loaded(null), MINUTE))[0]).toBe("1")
    const broken = keepOrderLinks(undefined, loaded(null), 0)
    expect(urlsOf(keepOrderLinks(broken, loaded("2"), MINUTE))[0]).toBe("2")
  })
})

describe("getImageRefetchInterval", () => {
  it("เฉพาะออเดอร์ที่มีรูปหรือสลิป", () => {
    const none = { ...first, items: [], payments: [] }
    expect(getImageRefetchInterval(undefined, 0)).toBe(false)
    expect(getImageRefetchInterval(none, 0)).toBe(false)
    expect(getImageRefetchInterval({ ...first, items: [] }, 0)).toBe(SIGNED_LINK_REFETCH_MS)
    expect(getImageRefetchInterval({ ...first, payments: [] }, 0)).toBe(SIGNED_LINK_REFETCH_MS)
  })

  it("นับจากอายุลิงก์ และไม่ถี่เกินไปแม้ลิงก์ครบกำหนดแล้ว", () => {
    expect(getImageRefetchInterval(first, 5 * MINUTE)).toBe(SIGNED_LINK_REFETCH_MS - 5 * MINUTE)
    for (const updatedAt of [SIGNED_LINK_REFETCH_MS - 1, LINK_LIFETIME]) {
      const interval = getImageRefetchInterval(first, updatedAt)
      expect(interval).toBeGreaterThanOrEqual(MINUTE / 2)
    }
    const late = SIGNED_LINK_REFETCH_MS - 1
    expect(late + Number(getImageRefetchInterval(first, late))).toBeLessThan(LINK_LIFETIME)
  })
})

describe("เปิดออเดอร์ค้างไว้", () => {
  afterEach(() => {
    environmentManager.setIsServer(() => true)
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it("โหลดใหม่ระหว่างทางไม่เปลี่ยนลิงก์ และลิงก์ที่แสดงอยู่ไม่เคยหมดอายุ", async () => {
    vi.useFakeTimers()
    // ไม่มี window ถ้าไม่ตั้ง refetchInterval จะไม่ทำงานเลย
    environmentManager.setIsServer(() => false)
    let round = 0
    const createdAt = new Map<string, number>()
    vi.spyOn(orderApi, "getById").mockImplementation(async () => {
      const name = String(++round)
      createdAt.set(name, Date.now())
      return loaded(name)
    })
    const client = new QueryClient()
    client.mount()
    const observer = new QueryObserver(client, orderQueries.detail("a"))
    const stop = observer.subscribe(() => undefined)
    const shown = () => urlsOf(observer.getCurrentResult().data!)[0]!
    await vi.advanceTimersByTimeAsync(0)
    expect(shown()).toBe("1")

    await vi.advanceTimersByTimeAsync(7 * MINUTE)
    await observer.refetch()
    expect(round).toBe(2)
    expect(shown()).toBe("1")

    for (let second = 0; second < 30 * 60; second += 10) {
      await vi.advanceTimersByTimeAsync(10_000)
      expect(Date.now() - createdAt.get(shown())!).toBeLessThan(LINK_LIFETIME)
    }
    expect(round).toBeLessThan(8)
    stop()
    client.unmount()
  })
})
