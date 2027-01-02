import {
  mutationOptions,
  queryOptions,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"

import { CUSTOMER } from "@/features/customer"
import { invalidateStock } from "@/features/inventory"
import { PAYMENT } from "@/features/payment"

import { orderApi } from "./order.api"
import { ORDER } from "./order.const"
import { getImageRefetchInterval, keepOrderLinks } from "./order.image-links"
import type { OrderType } from "./order.types"

export const orderQueries = {
  list: (params: OrderType.ListParams) =>
    queryOptions({
      queryKey: ORDER.queryKey.list(params),
      queryFn: () => orderApi.getAll(params),
    }),
  /** อยู่ใต้ key ของรายการ เพราะทุกอย่างที่ทำให้รายการเปลี่ยนทำให้จำนวนเปลี่ยนด้วย */
  counts: () =>
    queryOptions({
      queryKey: [...ORDER.queryKey.lists, "counts"] as const,
      queryFn: orderApi.getCounts,
    }),
  sellableSkus: (params: OrderType.SearchParams) =>
    queryOptions({
      queryKey: [...ORDER.queryKey.all, "sellable-skus", params] as const,
      queryFn: () => orderApi.getSellableSkus(params),
    }),
  sellableSets: (params: OrderType.SearchParams) =>
    queryOptions({
      queryKey: [...ORDER.queryKey.all, "sellable-sets", params] as const,
      queryFn: () => orderApi.getSellableSets(params),
    }),
  /** โหลดใหม่ทุกครั้งที่เปิดแผง แต่ไม่โหลดซ้ำระหว่างเลือก เพราะของที่เลือกอ้าง id ของกลุ่มในชุดที่เปิดมา */
  sellableSet: (id: string) =>
    queryOptions({
      queryKey: [...ORDER.queryKey.all, "sellable-set", id] as const,
      queryFn: () => orderApi.getSellableSet(id),
      staleTime: Infinity,
      gcTime: 0,
    }),
  /** ไม่ตั้ง staleTime เพราะการแพ้อาหารของลูกค้าต้องเป็นข้อมูลล่าสุดทุกครั้งที่เปิด */
  detail: (id: string) =>
    queryOptions({
      queryKey: ORDER.queryKey.detail(id),
      queryFn: async ({ client, queryKey }): Promise<OrderType.LoadedDetail> => {
        const order = await orderApi.getById(id)
        return keepOrderLinks(client.getQueryData(queryKey), order, Date.now())
      },
      refetchInterval: ({ state }) => getImageRefetchInterval(state.data, state.dataUpdatedAt),
    }),
}

export const createOrderMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: orderApi.create,
    // ค่าปริยายจะรอเงียบ ๆ จนกว่าจะออนไลน์ พนักงานจึงไม่รู้ว่าออเดอร์ยังไม่ถูกส่ง
    networkMode: "always",
    // หมดเวลาหรือเน็ตหลุดก็ต้องโหลดใหม่ เพราะ API อาจสร้างออเดอร์ไปแล้ว
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ORDER.queryKey.lists })
      // ออเดอร์ใหม่อาจมีเงินที่รับมาด้วย
      void queryClient.invalidateQueries({ queryKey: PAYMENT.queryKey.all })
      void queryClient.invalidateQueries({ queryKey: CUSTOMER.queryKey.lists })
    },
  })

export const updateOrderMutation = (queryClient: QueryClient, orderId: string) =>
  mutationOptions({
    mutationFn: (body: OrderType.UpdateBody) => orderApi.update(orderId, body),
    networkMode: "always",
    // ไม่สำเร็จก็ต้องโหลดใหม่ เพราะ API อาจบันทึกไปแล้ว หรือคนอื่นเพิ่งแก้ไป
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ORDER.queryKey.all })
      void queryClient.invalidateQueries({ queryKey: CUSTOMER.queryKey.lists })
    },
  })

export const changeOrderStatusMutation = (queryClient: QueryClient, orderId: string) =>
  mutationOptions({
    mutationFn: (body: OrderType.StatusBody) => orderApi.changeStatus(orderId, body),
    networkMode: "always",
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ORDER.queryKey.all })
      void queryClient.invalidateQueries({ queryKey: CUSTOMER.queryKey.lists })
      void invalidateStock(queryClient)
    },
  })

export const rescheduleOrderMutation = (queryClient: QueryClient, orderId: string) =>
  mutationOptions({
    mutationFn: (body: OrderType.RescheduleBody) => orderApi.reschedule(orderId, body),
    networkMode: "always",
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ORDER.queryKey.all })
    },
  })

export const eraseOrderMutation = (queryClient: QueryClient, orderId: string) => {
  const keys = [ORDER.queryKey.all, PAYMENT.queryKey.all]
  const refresh = () =>
    Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })))

  return mutationOptions({
    mutationFn: (body: OrderType.EraseBody) => orderApi.erasePersonalData(orderId, body),
    networkMode: "always",
    onSuccess: () => {
      // ลบออก ไม่ใช่แค่โหลดใหม่ เพราะระหว่างโหลดจะยังเห็นชื่อที่ล้างไปแล้ว
      for (const queryKey of keys) queryClient.removeQueries({ queryKey, type: "inactive" })
      return refresh()
    },
    // ยอดค้างอาจเพิ่งเปลี่ยน หรือ API อาจล้างไปแล้วแม้จะหมดเวลา
    onError: () => {
      void refresh()
    },
  })
}

export const prependActivity = <T extends OrderType.Detail>(
  order: T,
  activity: OrderType.Activity,
): T =>
  order.activities.some(({ id }) => id === activity.id)
    ? order
    : { ...order, activities: [activity, ...order.activities] }

export const addOrderNoteMutation = (queryClient: QueryClient, orderId: string) => {
  const { queryKey } = orderQueries.detail(orderId)

  return mutationOptions({
    mutationFn: (body: OrderType.NoteBody) => orderApi.addNote(orderId, body),
    onSuccess: (activity) => {
      // ช่องกรอกถูกล้างแล้ว บันทึกจึงต้องขึ้นทันทีแม้โหลดใหม่ไม่สำเร็จ
      queryClient.setQueryData(queryKey, (order) => order && prependActivity(order, activity))
    },
    // API อาจบันทึกไปแล้วแม้จะหมดเวลา หรือลูกค้าเพิ่งถูกเปลี่ยนหรือถูกลบ
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })
}

export const useAddOrderNote = (orderId: string) =>
  useMutation(addOrderNoteMutation(useQueryClient(), orderId))
