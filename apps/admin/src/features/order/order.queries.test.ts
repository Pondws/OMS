import { MutationObserver, QueryClient, QueryObserver } from "@tanstack/react-query"
import { expect, it, vi } from "vitest"

import { customerQueries } from "@/features/customer"
import { INVENTORY } from "@/features/inventory"
import { PRODUCT } from "@/features/product/product.const"
import { apiClient } from "@/lib/api-client"
import { ORDER_KEY } from "@/lib/order-query-key"

import { ORDER } from "./order.const"
import {
  addOrderNoteMutation,
  changeOrderStatusMutation,
  createOrderMutation,
  getImageRefetchInterval,
  isImageLinkOld,
  isShowingOldData,
  orderQueries,
  prependActivity,
  updateOrderMutation,
} from "./order.queries"
import type { OrderType } from "./order.types"

const LINK_LIFETIME = 10 * 60_000

const note = { id: "n", type: "NOTE" } as OrderType.Activity
const order = (images: unknown[], payments: unknown[] = []) =>
  ({
    items: [{ images: [] }, { images }],
    payments,
    activities: [{ id: "c" }],
  }) as unknown as OrderType.Detail

it("key ของแต่ละตัวกรองไม่ซ้ำกัน และโหลดรายการใหม่รวมจำนวนบนแท็บด้วย", async () => {
  const client = new QueryClient()
  const list = orderQueries.list({ page: 1, view: "pending" }).queryKey
  const counts = orderQueries.counts().queryKey
  const detail = orderQueries.detail("a").queryKey
  expect(list).not.toEqual(orderQueries.list({ page: 1, view: "all" }).queryKey)

  for (const key of [list, counts, detail]) client.setQueryData<unknown>(key, {})
  await client.invalidateQueries({ queryKey: ORDER.queryKey.lists })

  expect(client.getQueryState(list)?.isInvalidated).toBe(true)
  expect(client.getQueryState(counts)?.isInvalidated).toBe(true)
  expect(client.getQueryState(detail)?.isInvalidated).toBe(false)
})

it("โหลดใหม่ก่อนลิงก์รูปหมดอายุ เฉพาะออเดอร์ที่มีรูป", () => {
  const interval = getImageRefetchInterval(order([{ path: "a", url: null, smallUrl: null }]))
  expect(interval).toBeGreaterThan(0)
  expect(interval).toBeLessThan(LINK_LIFETIME)
  expect(getImageRefetchInterval(order([], [{ slip: { url: "a" } }]))).toBe(interval)
  expect(getImageRefetchInterval(order([], [{ slip: null }]))).toBe(false)
  expect(getImageRefetchInterval(undefined)).toBe(false)
})

it("รูปเสียทั้งที่ลิงก์ยังใหม่ ไม่ถือว่าหมดอายุ จึงไม่โหลดวน", () => {
  const loadedAt = 1_000_000
  expect(isImageLinkOld(loadedAt, loadedAt + 1_000)).toBe(false)
  // คำตอบใช้เวลาเดินทางได้ถึง 15 วินาที ลิงก์จึงหมดอายุก่อนครบ 10 นาทีนับจากที่ได้รับ
  expect(isImageLinkOld(loadedAt, loadedAt + LINK_LIFETIME - 15_000)).toBe(true)
})

it("บันทึกใหม่ขึ้นก่อน และไม่ซ้ำเมื่อโหลดประวัติใหม่มาแล้ว", () => {
  const added = prependActivity(order([]), note)
  expect(added.activities.map(({ id }) => id)).toEqual(["n", "c"])
  expect(prependActivity(added, note)).toBe(added)
})

it("โหลดใหม่ไม่สำเร็จแต่ยังมีข้อมูลเดิม ต้องบอกว่าข้อมูลอาจเก่า จนกว่าจะโหลดได้", async () => {
  const queryFn = vi.fn().mockResolvedValue("ใหม่").mockRejectedValueOnce(new Error("ล่ม"))
  const client = new QueryClient()
  client.setQueryData(["x"], "เดิม")
  const observer = new QueryObserver(client, { queryKey: ["x"], queryFn, retry: false })
  expect(isShowingOldData(observer.getCurrentResult())).toBe(false)

  const failed = await observer.refetch()
  expect(failed.data).toBe("เดิม")
  expect(isShowingOldData(failed)).toBe(true)
  expect(isShowingOldData(await observer.refetch())).toBe(false)
})

it("ออฟไลน์อยู่จึงยังโหลดใหม่ไม่ได้ ถือว่าข้อมูลอาจเก่า", () => {
  expect(isShowingOldData({ isRefetchError: false, isPaused: true })).toBe(true)
})

it("เพิ่มบันทึกไม่ได้ก็โหลดออเดอร์ใหม่ ฟอร์มจะได้หายไปเมื่อลูกค้าเพิ่งถูกลบ", async () => {
  vi.spyOn(apiClient, "post").mockRejectedValueOnce(new Error("409"))
  const client = new QueryClient()
  const { queryKey } = orderQueries.detail("a")
  client.setQueryData(queryKey, order([]))

  const add = new MutationObserver(client, addOrderNoteMutation(client, "a"))
  await expect(add.mutate({ note: "ก" })).rejects.toThrow()

  expect(client.getQueryState(queryKey)?.isInvalidated).toBe(true)
})

it("ทุก key อยู่ใต้ ORDER_KEY การลบลูกค้าจึงล้าง cache ของออเดอร์ได้หมด", () => {
  const keys = [orderQueries.list({}), orderQueries.counts(), orderQueries.detail("a")]
  expect(keys.map(({ queryKey }) => queryKey[0])).toEqual([ORDER_KEY, ORDER_KEY, ORDER_KEY])
})

it.each([
  ["สร้างสำเร็จ", () => Promise.resolve({ status: 201, data: { data: { id: "a", number: 1 } } })],
  ["ไม่รู้ผล ออเดอร์อาจถูกสร้างไปแล้ว", () => Promise.reject(new Error("หมดเวลา"))],
])("%s รายการออเดอร์และยอดของลูกค้าต้องโหลดใหม่", async (_label, respond) => {
  vi.spyOn(apiClient, "post").mockImplementationOnce(respond)
  const client = new QueryClient()
  const keys = [orderQueries.list({}).queryKey, customerQueries.list({}).queryKey]
  for (const key of keys) client.setQueryData<unknown>(key, {})

  const create = new MutationObserver(client, createOrderMutation(client))
  await create.mutate({} as OrderType.CreateBody).catch(() => undefined)

  expect(keys.map((key) => client.getQueryState(key)?.isInvalidated)).toEqual([true, true])
})

it.each([
  [
    "สำเร็จ",
    () =>
      Promise.resolve({
        data: { data: { id: "a", status: "READY", updatedAt: "2026-12-18T09:00:00.000Z" } },
      }),
  ],
  ["ไม่รู้ผลหรือถูกปฏิเสธ", () => Promise.reject(new Error("หมดเวลา"))],
])("เปลี่ยนสถานะ%s ออเดอร์ ลูกค้า สต็อก และสินค้าต้องโหลดใหม่", async (_label, respond) => {
  vi.spyOn(apiClient, "post").mockImplementationOnce(respond)
  const client = new QueryClient()
  const keys = [
    orderQueries.detail("a").queryKey,
    orderQueries.list({ customerId: "c" }).queryKey,
    orderQueries.counts().queryKey,
    orderQueries.sellableSkus({}).queryKey,
    customerQueries.list({}).queryKey,
    INVENTORY.queryKey.list({}),
    INVENTORY.queryKey.movements({}),
    PRODUCT.queryKey.list({}),
  ]
  for (const key of keys) client.setQueryData<unknown>(key, {})

  const change = new MutationObserver(client, changeOrderStatusMutation(client, "a"))
  await change.mutate({} as OrderType.StatusBody).catch(() => undefined)

  expect(keys.filter((key) => !client.getQueryState(key)?.isInvalidated)).toEqual([])
})

it.each([
  [
    "สำเร็จ",
    () =>
      Promise.resolve({
        data: { data: { id: "a", status: "PENDING", updatedAt: "2026-12-18T09:00:00.000Z" } },
      }),
  ],
  ["ไม่รู้ผลหรือถูกปฏิเสธ", () => Promise.reject(new Error("หมดเวลา"))],
])("แก้ออเดอร์%s ออเดอร์ จำนวนบนแท็บ ประวัติของลูกค้า และยอดจองต้องโหลดใหม่", async (_label, respond) => {
  vi.spyOn(apiClient, "put").mockImplementationOnce(respond)
  const client = new QueryClient()
  const keys = [
    orderQueries.detail("a").queryKey,
    orderQueries.list({ customerId: "c" }).queryKey,
    orderQueries.counts().queryKey,
    orderQueries.sellableSkus({}).queryKey,
    customerQueries.list({}).queryKey,
  ]
  for (const key of keys) client.setQueryData<unknown>(key, {})

  const update = new MutationObserver(client, updateOrderMutation(client, "a"))
  await update.mutate({} as OrderType.UpdateBody).catch(() => undefined)

  expect(keys.filter((key) => !client.getQueryState(key)?.isInvalidated)).toEqual([])
})
