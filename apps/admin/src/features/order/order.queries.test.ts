import { MutationObserver, QueryClient, QueryObserver } from "@tanstack/react-query"
import { expect, it, vi } from "vitest"

import { customerQueries } from "@/features/customer"
import { INVENTORY } from "@/features/inventory"
import { paymentQueries } from "@/features/payment/payment.queries"
import { PRODUCT } from "@/features/product/product.const"
import { apiClient } from "@/lib/api-client"
import { ORDER_KEY } from "@/lib/order-query-key"

import { ORDER } from "./order.const"
import {
  addOrderNoteMutation,
  changeOrderStatusMutation,
  createOrderMutation,
  eraseOrderMutation,
  getImageRefetchInterval,
  orderQueries,
  prependActivity,
  rescheduleOrderMutation,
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

it("บันทึกใหม่ขึ้นก่อน และไม่ซ้ำเมื่อโหลดประวัติใหม่มาแล้ว", () => {
  const added = prependActivity(order([]), note)
  expect(added.activities.map(({ id }) => id)).toEqual(["n", "c"])
  expect(prependActivity(added, note)).toBe(added)
})

it("เพิ่มบันทึกไม่ได้ก็โหลดออเดอร์ใหม่ หน้าจะได้แสดงลูกค้าที่เพิ่งเปลี่ยนหรือถูกลบ", async () => {
  vi.spyOn(apiClient, "post").mockRejectedValueOnce(new Error("409"))
  const client = new QueryClient()
  const { queryKey } = orderQueries.detail("a")
  client.setQueryData(queryKey, order([]))

  const add = new MutationObserver(client, addOrderNoteMutation(client, "a"))
  await expect(add.mutate({ note: "ก", customerId: null })).rejects.toThrow()

  expect(client.getQueryState(queryKey)?.isInvalidated).toBe(true)
})

it("ทุก key อยู่ใต้ ORDER_KEY การลบลูกค้าจึงล้าง cache ของออเดอร์ได้หมด", () => {
  const keys = [orderQueries.list({}), orderQueries.counts(), orderQueries.detail("a")]
  expect(keys.map(({ queryKey }) => queryKey[0])).toEqual([ORDER_KEY, ORDER_KEY, ORDER_KEY])
})

it.each([
  ["สร้างสำเร็จ", () => Promise.resolve({ status: 201, data: { data: { id: "a", number: 1 } } })],
  ["ไม่รู้ผล ออเดอร์อาจถูกสร้างไปแล้ว", () => Promise.reject(new Error("หมดเวลา"))],
])("%s รายการออเดอร์ รายการเงิน และยอดของลูกค้าต้องโหลดใหม่", async (_label, respond) => {
  vi.spyOn(apiClient, "post").mockImplementationOnce(respond)
  const client = new QueryClient()
  const keys = [
    orderQueries.list({}).queryKey,
    customerQueries.list({}).queryKey,
    paymentQueries.list({}).queryKey,
    paymentQueries.counts().queryKey,
  ]
  for (const key of keys) client.setQueryData<unknown>(key, {})

  const create = new MutationObserver(client, createOrderMutation(client))
  await create.mutate({} as OrderType.CreateBody).catch(() => undefined)

  expect(keys.filter((key) => !client.getQueryState(key)?.isInvalidated)).toEqual([])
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

it("เลื่อนนัดไม่รู้ผล ออเดอร์ รายการ และจำนวนบนแท็บต้องโหลดใหม่", async () => {
  vi.spyOn(apiClient, "post").mockRejectedValueOnce(new Error("หมดเวลา"))
  const client = new QueryClient()
  const keys = [
    orderQueries.detail("a").queryKey,
    orderQueries.list({}).queryKey,
    orderQueries.counts().queryKey,
  ]
  for (const key of keys) client.setQueryData<unknown>(key, {})

  const reschedule = new MutationObserver(client, rescheduleOrderMutation(client, "a"))
  await reschedule.mutate({} as OrderType.RescheduleBody).catch(() => undefined)

  expect(keys.filter((key) => !client.getQueryState(key)?.isInvalidated)).toEqual([])
})

const eraseWith = async (respond: () => Promise<unknown>) => {
  vi.spyOn(apiClient, "delete").mockImplementationOnce(respond)
  const client = new QueryClient()
  const open = orderQueries.detail("a").queryKey
  const closed = [
    orderQueries.list({}).queryKey,
    orderQueries.detail("b").queryKey,
    paymentQueries.list({}).queryKey,
  ]
  for (const key of [open, ...closed]) {
    client.setQueryData<unknown>(key, { customerName: "สมใจ" })
  }
  const load = vi.fn().mockResolvedValue({ customerName: null })
  const stop = new QueryObserver(client, {
    queryKey: open,
    queryFn: load,
    staleTime: Infinity,
  }).subscribe(() => undefined)

  const erase = new MutationObserver(client, eraseOrderMutation(client, "a"))
  const result = await erase.mutate({ isOpenMoneyShown: false }).then(
    () => "สำเร็จ",
    () => "ไม่สำเร็จ",
  )
  const names = [open, ...closed].map((key) => client.getQueryData<unknown>(key))
  return { client, closed, load, names, result, stop }
}

it("ล้างข้อมูลแล้วไม่เหลือชื่อใน cache ที่ปิดอยู่ และออเดอร์ที่เปิดอยู่โหลดใหม่เสร็จแล้ว", async () => {
  const { names, result, stop } = await eraseWith(() => Promise.resolve({ data: "" }))
  stop()
  expect(result).toBe("สำเร็จ")
  expect(names).toEqual([{ customerName: null }, undefined, undefined, undefined])
})

it("ล้างไม่สำเร็จหรือไม่รู้ผล ออเดอร์ รายการออเดอร์ และรายการเงินต้องโหลดใหม่", async () => {
  const { client, closed, load, result, stop } = await eraseWith(() =>
    Promise.reject(new Error("หมดเวลา")),
  )
  stop()
  expect(result).toBe("ไม่สำเร็จ")
  expect(load).toHaveBeenCalledOnce()
  expect(closed.filter((key) => !client.getQueryState(key)?.isInvalidated)).toEqual([])
})
