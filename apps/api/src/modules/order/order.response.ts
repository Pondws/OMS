import type { Prisma, UserRole } from "../../../generated/prisma/client"
import { smallImagePath } from "../../lib/image-storage"
import { paymentActions } from "../payment/payment.rules"
import type { orderActivitySelect, orderDetailSelect } from "./order.select"
import type { StatusStep } from "./order.status"

type Users = Map<string, { id: string; name: string }>
type ActivityRow = Prisma.OrderActivityGetPayload<{ select: typeof orderActivitySelect }>
type PaymentRow = Prisma.OrderGetPayload<{ select: typeof orderDetailSelect }>["payments"][number]

/** ลิงก์เป็น null เมื่อ storage ใช้ไม่ได้ */
export const toImage = (path: string, urls: Map<string, string>) => ({
  url: urls.get(path) ?? null,
  smallUrl: urls.get(smallImagePath(path)) ?? null,
})

export const toActivity = ({ createdById, payment, ...activity }: ActivityRow, users: Users) => ({
  ...activity,
  createdBy: users.get(createdById) ?? null,
  payment: payment && { ...payment, amount: payment.amount.toFixed(2) },
})

type PaymentContext = {
  role: UserRole
  netReceived: Prisma.Decimal
  urls: Map<string, string>
  users: Users
}

export const toPayment = (
  { slipPath, createdById, checkedById, ...payment }: PaymentRow,
  { role, netReceived, urls, users }: PaymentContext,
) => ({
  ...payment,
  amount: payment.amount.toFixed(2),
  createdBy: users.get(createdById) ?? null,
  checkedBy: checkedById ? (users.get(checkedById) ?? null) : null,
  slip: slipPath ? toImage(slipPath, urls) : null,
  actions: paymentActions(role, payment, netReceived),
})

export const toStatusStep = ({ blockers, amountToReturn, ...step }: StatusStep) => ({
  ...step,
  blockers: blockers.map(({ message }) => message),
  amountToReturn: amountToReturn?.toFixed(2) ?? null,
})
