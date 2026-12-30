import { Request, Response } from "express"

import { customerService } from "./customer.service"

export const customerController = {
  getAll: async (_req: Request, res: Response) => {
    const { data, meta } = await customerService.getAll(res.locals.query)
    res.json({ data, meta })
  },
  getById: async (_req: Request, res: Response) => {
    const data = await customerService.getById(res.locals.params.id)
    res.json({ data })
  },
  create: async (req: Request, res: Response) => {
    const data = await customerService.create(req.body)
    res.status(201).json({ data })
  },
  update: async (req: Request, res: Response) => {
    const data = await customerService.update(res.locals.params.id, req.body)
    res.json({ data })
  },
  getOpenMoney: async (req: Request, res: Response) => {
    const data = await customerService.getOpenMoney(req.user!.role, res.locals.params.id)
    res.json({ data })
  },
  delete: async (req: Request, res: Response) => {
    await customerService.delete(res.locals.params.id, req.body)
    res.status(204).end()
  },
}
