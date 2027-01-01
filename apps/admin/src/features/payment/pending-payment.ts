import { z } from "zod"

import { pendingRequestStore } from "@/lib/pending-request"

import { PAYMENT_METHODS } from "./payment.response"
import type { PaymentType } from "./payment.types"

type Owner = { userId: string; orderId: string }

const fields = { requestId: z.uuid(), amount: z.string() }

export const pendingReceipt = ({ userId, orderId }: Owner) => {
  const shared = { ...fields, orderId: z.literal(orderId), reason: z.string().optional() }
  return pendingRequestStore<PaymentType.ReceiveBody>({
    userId,
    name: `receive:${orderId}`,
    schema: z.discriminatedUnion("method", [
      z.object({ ...shared, method: z.literal("CASH") }),
      z.object({ ...shared, method: z.literal("TRANSFER"), slipPath: z.string() }),
    ]),
  })
}

export const pendingRefund = ({ userId, orderId }: Owner) =>
  pendingRequestStore<PaymentType.RefundBody>({
    userId,
    name: `refund:${orderId}`,
    schema: z.object({
      ...fields,
      orderId: z.literal(orderId),
      method: z.enum(PAYMENT_METHODS),
      reason: z.string(),
    }),
  })
