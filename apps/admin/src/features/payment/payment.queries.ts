import { mutationOptions, type QueryClient } from "@tanstack/react-query"

import { ORDER_KEY } from "@/lib/order-query-key"

import { paymentApi } from "./payment.api"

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
