import { apiClient } from "@/lib/api-client"
import { postImages } from "@/lib/upload-image-api"

import { paymentResponse as response } from "./payment.response"
import type { PaymentType } from "./payment.types"

const PREFIX_PAYMENT = "/payments"

const post = async (path: string, body: object) => {
  const res = await apiClient.post(`${PREFIX_PAYMENT}${path}`, body)
  return response.saved.parse(res.data).data
}

type Reason = { id: string; reason: string }

export const paymentApi = {
  /** คำขอที่มี requestId เดิมได้รายการเดิมกลับมา ไม่รับเงินเพิ่ม */
  receive: (body: PaymentType.ReceiveBody) => post("", body),
  refund: (body: PaymentType.RefundBody) => post("/refunds", body),
  confirm: ({ id, amount }: { id: string; amount: string }) => post(`/${id}/confirm`, { amount }),
  reject: ({ id, reason }: Reason) => post(`/${id}/reject`, { reason }),
  void: ({ id, reason }: Reason) => post(`/${id}/void`, { reason }),
  uploadSlip: async (file: File) => {
    const data = await postImages("/order-files", "slips", [file])
    return response.files.parse(data).data[0].path
  },
}
