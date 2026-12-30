import { Request, Response } from "express"

import type { Prisma } from "../../../generated/prisma/client"
import { confirmPayment, rejectPayment, voidPayment } from "./change-payment"
import { paymentService } from "./payment.service"
import { receivePayment, refundPayment } from "./record-payment"

const toResponse = <T extends { amount: Prisma.Decimal }>(payment: T) => ({
  ...payment,
  amount: payment.amount.toFixed(2),
})

export const paymentController = {
  getAll: async (req: Request, res: Response) => {
    const { data, meta, totals } = await paymentService.getAll(req.user!.role, res.locals.query)
    res.json({ data, meta, totals })
  },
  getCounts: async (_req: Request, res: Response) => {
    const data = await paymentService.getCounts()
    res.json({ data })
  },
  getById: async (req: Request, res: Response) => {
    const data = await paymentService.getById(req.user!.role, res.locals.params.id)
    res.json({ data })
  },
  receive: async (req: Request, res: Response) => {
    const { payment, isNew } = await receivePayment(req.user!, req.body)
    // 200 บอกว่าเป็นรายการเดิมจากการส่งซ้ำ ไม่ได้รับเงินเพิ่ม
    res.status(isNew ? 201 : 200).json({ data: toResponse(payment) })
  },
  refund: async (req: Request, res: Response) => {
    const { payment, isNew } = await refundPayment(req.user!, req.body)
    res.status(isNew ? 201 : 200).json({ data: toResponse(payment) })
  },
  confirm: async (req: Request, res: Response) => {
    const payment = await confirmPayment(req.user!, res.locals.params.id, req.body)
    res.json({ data: toResponse(payment) })
  },
  reject: async (req: Request, res: Response) => {
    const payment = await rejectPayment(req.user!, res.locals.params.id, req.body)
    res.json({ data: toResponse(payment) })
  },
  void: async (req: Request, res: Response) => {
    const payment = await voidPayment(req.user!, res.locals.params.id, req.body)
    res.json({ data: toResponse(payment) })
  },
}
