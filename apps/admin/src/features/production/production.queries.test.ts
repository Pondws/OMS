import { MutationObserver, QueryClient } from "@tanstack/react-query"
import { AxiosError, type AxiosResponse } from "axios"
import { afterEach, describe, expect, it, vi } from "vitest"

import { customerQueries } from "@/features/customer"
import { INVENTORY } from "@/features/inventory"
import { ORDER } from "@/features/order"
import { PRODUCT } from "@/features/product/product.const"
import { apiClient } from "@/lib/api-client"

import { ticket } from "./production.fixtures"
import {
  changeTicketStatusMutation,
  getTicketRefetchInterval,
  PRODUCTION_REFETCH_MS,
  productionQueries,
  ticketPrintQuery,
} from "./production.queries"
import type { ProductionType } from "./production.types"

const loaded: ProductionType.LoadedTicket = { ticket, linksLoadedAt: 0 }

const refuse = (status: number) =>
  new AxiosError("ไม่สำเร็จ", undefined, undefined, undefined, { status } as AxiosResponse)

afterEach(() => vi.restoreAllMocks())

it("key ของแต่ละมุมมองและตัวกรองไม่ซ้ำกัน", () => {
  const keys = [
    productionQueries.list({ view: "today", customOnly: false }).queryKey,
    productionQueries.list({ view: "week", customOnly: false }).queryKey,
    productionQueries.list({ view: "today", customOnly: true }).queryKey,
  ]
  expect(new Set(keys.map((key) => JSON.stringify(key))).size).toBe(3)
})

it("รายการและใบงานโหลดใหม่เองทุก 30 วินาที แต่ไม่ถามซ้ำเมื่อใบงานไม่อยู่แล้ว", () => {
  expect(PRODUCTION_REFETCH_MS).toBe(30_000)
  expect(productionQueries.list({ view: "today", customOnly: false }).refetchInterval).toBe(30_000)
  expect(getTicketRefetchInterval({ ticket, linksLoadedAt: 0 })).toBe(30_000)
  // เปิดครั้งแรกไม่สำเร็จ ต้องลองต่อเอง
  expect(getTicketRefetchInterval(undefined)).toBe(30_000)
  expect(getTicketRefetchInterval(null)).toBe(false)
})

it("หน้าพิมพ์โหลดใหม่ทุกครั้งที่เปิด แต่ไม่โหลดเองระหว่างที่กำลังพิมพ์", () => {
  expect(ticketPrintQuery("a")).toMatchObject({
    queryKey: productionQueries.detail("a").queryKey,
    refetchOnMount: "always",
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
})

describe("ใบงานเดียว", () => {
  const { queryKey } = productionQueries.detail("a")
  const load = (client: QueryClient) =>
    client.fetchQuery({ ...productionQueries.detail("a"), retry: false })

  it("โหลดซ้ำแล้วลิงก์รูปไม่เปลี่ยน", async () => {
    const [item] = ticket.items
    const images = [{ ...item.images[0], url: "https://new/a", smallUrl: "https://new/a-sm" }]
    vi.spyOn(apiClient, "get")
      .mockResolvedValueOnce({ data: { data: ticket } })
      .mockResolvedValueOnce({ data: { data: { ...ticket, items: [{ ...item, images }] } } })
    const client = new QueryClient()

    const first = await load(client)
    expect((await load(client))?.ticket.items).toEqual(first?.ticket.items)
  })

  it.each([404, 400])("ตอบ %i แล้วไม่เหลือใบงานเดิมใน cache", async (status) => {
    vi.spyOn(apiClient, "get").mockRejectedValue(refuse(status))
    const client = new QueryClient()
    client.setQueryData(queryKey, loaded)

    await expect(load(client)).resolves.toBeNull()
    expect(client.getQueryData(queryKey)).toBeNull()
  })

  it("โหลดไม่สำเร็จแบบอื่นยังเก็บใบงานเดิมไว้ และรู้ว่าเป็นข้อมูลเก่า", async () => {
    vi.spyOn(apiClient, "get").mockRejectedValue(refuse(500))
    const client = new QueryClient()
    client.setQueryData(queryKey, loaded)

    await expect(load(client)).rejects.toThrow()
    expect(client.getQueryData(queryKey)?.ticket).toEqual(ticket)
    expect(client.getQueryState(queryKey)?.status).toBe("error")
  })
})

it.each([
  [
    "สำเร็จ",
    () =>
      Promise.resolve({
        data: { data: { id: "a", status: "READY", updatedAt: ticket.updatedAt } },
      }),
  ],
  ["ถูกปฏิเสธหรือไม่รู้ผล", () => Promise.reject(new Error("หมดเวลา"))],
])("เริ่มหรือทำเสร็จ%s งานผลิต ออเดอร์ ลูกค้า และสต็อกต้องโหลดใหม่", async (_label, respond) => {
  vi.spyOn(apiClient, "post").mockImplementationOnce(respond)
  const client = new QueryClient()
  const keys = [
    productionQueries.list({ view: "today", customOnly: false }).queryKey,
    productionQueries.detail("a").queryKey,
    ORDER.queryKey.detail("a"),
    ORDER.queryKey.list({}),
    customerQueries.list({}).queryKey,
    INVENTORY.queryKey.list({}),
    INVENTORY.queryKey.movements({}),
    PRODUCT.queryKey.list({}),
  ]
  for (const key of keys) client.setQueryData<unknown>(key, {})

  const change = new MutationObserver(client, changeTicketStatusMutation(client, "a"))
  await change.mutate({} as ProductionType.StatusBody).catch(() => undefined)

  expect(keys.filter((key) => !client.getQueryState(key)?.isInvalidated)).toEqual([])
})
