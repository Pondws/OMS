import { mutationOptions, queryOptions, type QueryClient } from "@tanstack/react-query"

import { CUSTOMER } from "@/features/customer"
import { invalidateStock } from "@/features/inventory"
import { ORDER } from "@/features/order"
import { isNotFoundError } from "@/lib/handle-error"

import { productionApi } from "./production.api"
import { PRODUCTION } from "./production.const"
import { keepImageLinks } from "./production.image-links"
import type { ProductionType } from "./production.types"

export const PRODUCTION_REFETCH_MS = 30_000

export const getTicketRefetchInterval = (data: ProductionType.LoadedTicket | null | undefined) =>
  data === null ? false : PRODUCTION_REFETCH_MS

export const productionQueries = {
  list: (params: ProductionType.ListParams) =>
    queryOptions({
      queryKey: PRODUCTION.queryKey.list(params),
      queryFn: () => productionApi.getAll(params),
      refetchInterval: PRODUCTION_REFETCH_MS,
    }),
  /**
   * โหลดใหม่เองด้วย เพราะการแพ้อาหารของลูกค้าเปลี่ยนได้โดยที่ `updatedAt` เท่าเดิม API จึงไม่ตอบ 409
   * ได้ `null` เมื่อใบงานไม่อยู่แล้ว ใบงานเดิมจึงไม่ค้างใน cache
   */
  detail: (id: string) =>
    queryOptions({
      queryKey: PRODUCTION.queryKey.detail(id),
      queryFn: async ({ client, queryKey }): Promise<ProductionType.LoadedTicket | null> => {
        try {
          const ticket = await productionApi.getById(id)
          return keepImageLinks(client.getQueryData(queryKey), ticket, Date.now())
        } catch (error) {
          if (isNotFoundError(error)) return null
          throw error
        }
      },
      refetchInterval: (query) => getTicketRefetchInterval(query.state.data),
    }),
}

export const changeTicketStatusMutation = (queryClient: QueryClient, orderId: string) =>
  mutationOptions({
    mutationFn: (body: ProductionType.StatusBody) => productionApi.changeStatus(orderId, body),
    // ค่าปริยายจะรอเงียบ ๆ จนกว่าจะออนไลน์ ครัวจึงไม่รู้ว่ายังไม่ถูกส่ง
    networkMode: "always",
    // ไม่สำเร็จก็ต้องโหลดใหม่ เพราะ API อาจบันทึกไปแล้ว หรือคนอื่นเพิ่งแก้ไป
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: PRODUCTION.queryKey.all })
      void queryClient.invalidateQueries({ queryKey: ORDER.queryKey.all })
      void queryClient.invalidateQueries({ queryKey: CUSTOMER.queryKey.lists })
      void invalidateStock(queryClient)
    },
  })

/** ใบที่พิมพ์ต้องมาจากการโหลดครั้งใหม่ แล้วไม่เปลี่ยนเองจนกว่าจะสั่งพิมพ์อีก */
export const ticketPrintQuery = (id: string) =>
  queryOptions({
    ...productionQueries.detail(id),
    refetchOnMount: "always",
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // ค่าปริยายจะรอเงียบ ๆ จนกว่าจะออนไลน์ แทนที่จะบอกว่าโหลดไม่ได้
    networkMode: "always",
  })
