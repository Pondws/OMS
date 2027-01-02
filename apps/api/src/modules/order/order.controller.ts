import { Request, Response } from "express"

import { orderService } from "./order.service"

export const orderController = {
  getAll: async (_req: Request, res: Response) => {
    const { data, meta } = await orderService.getAll(res.locals.query)
    res.json({ data, meta })
  },
  getCounts: async (_req: Request, res: Response) => {
    const data = await orderService.getCounts()
    res.json({ data })
  },
  getSchedule: async (_req: Request, res: Response) => {
    const { data, meta } = await orderService.getSchedule(res.locals.query)
    res.json({ data, meta })
  },
  getSellableSkus: async (_req: Request, res: Response) => {
    const data = await orderService.getSellableSkus(res.locals.query)
    res.json({ data })
  },
  getSellableSets: async (_req: Request, res: Response) => {
    const data = await orderService.getSellableSets(res.locals.query)
    res.json({ data })
  },
  getSellableSet: async (_req: Request, res: Response) => {
    const data = await orderService.getSellableSet(res.locals.params.id)
    res.json({ data })
  },
  getById: async (req: Request, res: Response) => {
    const data = await orderService.getById(req.user!.role, res.locals.params.id)
    res.json({ data })
  },
  create: async (req: Request, res: Response) => {
    const { order, isNew } = await orderService.create(req.user!, req.body)
    // 200 บอกว่าเป็นออเดอร์เดิมจากการส่งซ้ำ ไม่ได้สร้างใหม่
    res.status(isNew ? 201 : 200).json({ data: order })
  },
  update: async (req: Request, res: Response) => {
    const data = await orderService.update(req.user!, res.locals.params.id, req.body)
    res.json({ data })
  },
  changeStatus: async (req: Request, res: Response) => {
    const data = await orderService.changeStatus(req.user!, res.locals.params.id, req.body)
    res.json({ data })
  },
  reschedule: async (req: Request, res: Response) => {
    const data = await orderService.reschedule(req.user!, res.locals.params.id, req.body)
    res.json({ data })
  },
  addNote: async (req: Request, res: Response) => {
    const { activity, isNew } = await orderService.addNote(
      req.user!.id,
      res.locals.params.id,
      req.body,
    )
    // 200 บอกว่าเป็นบันทึกเดิมจากการส่งซ้ำ ไม่ได้สร้างใหม่
    res.status(isNew ? 201 : 200).json({ data: activity })
  },
  erasePersonalData: async (req: Request, res: Response) => {
    await orderService.erasePersonalData(req.user!, res.locals.params.id, req.body)
    res.status(204).end()
  },
}
