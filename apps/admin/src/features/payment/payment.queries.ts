import { mutationOptions, queryOptions, type QueryClient } from "@tanstack/react-query"

import { ORDER_KEY } from "@/lib/order-query-key"

import { paymentApi } from "./payment.api"
import { PAYMENT } from "./payment.const"
import type { PaymentType } from "./payment.types"

export const paymentQueries = {
  list: (params: PaymentType.ListParams) =>
    queryOptions({
      queryKey: PAYMENT.queryKey.list(params),
      queryFn: () => paymentApi.getAll(params),
    }),
  /** อยู่ใต้ key ของรายการ เพราะทุกอย่างที่ทำให้รายการเปลี่ยนทำให้จำนวนเปลี่ยนด้วย */
  counts: () =>
    queryOptions({
      queryKey: [...PAYMENT.queryKey.lists, "counts"] as const,
      queryFn: paymentApi.getCounts,
    }),
  slipCheck: (id: string) =>
    queryOptions({
      queryKey: PAYMENT.queryKey.slipCheck(id),
      queryFn: () => paymentApi.getSlipCheck(id),
    }),
}

export const paymentMutations = (queryClient: QueryClient) => {
  const shared = {
    // ค่าปริยายจะรอเงียบ ๆ จนกว่าจะออนไลน์ พนักงานจึงไม่รู้ว่าเงินยังไม่ถูกบันทึก
    networkMode: "always",
    // ไม่สำเร็จก็ต้องโหลดใหม่ เพราะ API อาจบันทึกไปแล้ว หรือคนอื่นเพิ่งทำรายการนี้ไป
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [ORDER_KEY] })
    },
  } as const

  return {
    receive: mutationOptions({ mutationFn: paymentApi.receive, ...shared }),
    refund: mutationOptions({ mutationFn: paymentApi.refund, ...shared }),
    confirm: mutationOptions({ mutationFn: paymentApi.confirm, ...shared }),
    reject: mutationOptions({ mutationFn: paymentApi.reject, ...shared }),
    void: mutationOptions({ mutationFn: paymentApi.void, ...shared }),
  }
}
