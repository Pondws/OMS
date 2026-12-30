import {
  mutationOptions,
  queryOptions,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"

import { CUSTOMER } from "@/features/customer"
import { invalidateStock } from "@/features/inventory"

import { orderApi } from "./order.api"
import { ORDER } from "./order.const"
import type { OrderNoteValues } from "./order.schema"
import type { OrderType } from "./order.types"

// ลิงก์รูปจาก API มีอายุ 10 นาที
const IMAGE_REFETCH_MS = 8 * 60_000
const IMAGE_LINK_OLD_MS = 9 * 60_000

export const getImageRefetchInterval = (order: OrderType.Detail | undefined) =>
  order?.items.some(({ images }) => images.length > 0) || order?.payments.some(({ slip }) => slip)
    ? IMAGE_REFETCH_MS
    : false

/** รูปที่เสียทั้งที่ลิงก์ยังใหม่ โหลดออเดอร์อีกครั้งก็ไม่ช่วย และจะวนไม่จบ */
export const isImageLinkOld = (loadedAt: number, now: number) => now - loadedAt > IMAGE_LINK_OLD_MS

/** โหลดใหม่ไม่ได้ ข้อมูลที่แสดงอยู่จึงอาจไม่ใช่ล่าสุด */
export const isShowingOldData = ({
  isRefetchError,
  isPaused,
}: {
  isRefetchError: boolean
  isPaused: boolean
}) => isRefetchError || isPaused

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
  sellableSkus: (params: OrderType.SellableSkuParams) =>
    queryOptions({
      queryKey: [...ORDER.queryKey.all, "sellable-skus", params] as const,
      queryFn: () => orderApi.getSellableSkus(params),
    }),
  /** ไม่ตั้ง staleTime เพราะการแพ้อาหารของลูกค้าต้องเป็นข้อมูลล่าสุดทุกครั้งที่เปิด */
  detail: (id: string) =>
    queryOptions({
      queryKey: ORDER.queryKey.detail(id),
      queryFn: () => orderApi.getById(id),
      refetchInterval: (query) => getImageRefetchInterval(query.state.data),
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
      void queryClient.invalidateQueries({ queryKey: CUSTOMER.queryKey.lists })
    },
  })

export const updateOrderMutation = (queryClient: QueryClient, orderId: string) =>
  mutationOptions({
    mutationFn: (body: OrderType.UpdateBody) => orderApi.update(orderId, body),
    // ค่าปริยายจะรอเงียบ ๆ จนกว่าจะออนไลน์ พนักงานจึงไม่รู้ว่ายังไม่ได้บันทึก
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
    // ค่าปริยายจะรอเงียบ ๆ จนกว่าจะออนไลน์ พนักงานจึงไม่รู้ว่าสถานะยังไม่เปลี่ยน
    networkMode: "always",
    // ไม่สำเร็จก็ต้องโหลดใหม่ เพราะ API อาจเปลี่ยนไปแล้ว หรือคนอื่นเพิ่งเปลี่ยนไป
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ORDER.queryKey.all })
      void queryClient.invalidateQueries({ queryKey: CUSTOMER.queryKey.lists })
      void invalidateStock(queryClient)
    },
  })

export const prependActivity = (order: OrderType.Detail, activity: OrderType.Activity) =>
  order.activities.some(({ id }) => id === activity.id)
    ? order
    : { ...order, activities: [activity, ...order.activities] }

export const addOrderNoteMutation = (queryClient: QueryClient, orderId: string) => {
  const { queryKey } = orderQueries.detail(orderId)

  return mutationOptions({
    mutationFn: (values: OrderNoteValues) => orderApi.addNote(orderId, values),
    onSuccess: (activity) => {
      // ช่องกรอกถูกล้างแล้ว บันทึกจึงต้องขึ้นทันทีแม้โหลดใหม่ไม่สำเร็จ
      queryClient.setQueryData(queryKey, (order) => order && prependActivity(order, activity))
    },
    // API อาจบันทึกไปแล้วแม้จะหมดเวลา หรือลูกค้าเพิ่งถูกลบจนเพิ่มบันทึกไม่ได้อีก
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })
}

export const useAddOrderNote = (orderId: string) =>
  useMutation(addOrderNoteMutation(useQueryClient(), orderId))
