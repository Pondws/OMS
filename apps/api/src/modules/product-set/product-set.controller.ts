import { Request, Response } from "express"

import { productSetService } from "./product-set.service"

export const productSetController = {
  getAll: async (_req: Request, res: Response) => {
    const { data, meta } = await productSetService.getAll(res.locals.query)
    res.json({ data, meta })
  },
  getById: async (_req: Request, res: Response) => {
    const data = await productSetService.getById(res.locals.params.id)
    res.json({ data })
  },
  create: async (req: Request, res: Response) => {
    const data = await productSetService.create(req.body)
    res.status(201).json({ data })
  },
  update: async (req: Request, res: Response) => {
    const data = await productSetService.update(res.locals.params.id, req.body)
    res.json({ data })
  },
  updateStatus: async (req: Request, res: Response) => {
    const data = await productSetService.updateStatus(res.locals.params.id, req.body)
    res.json({ data })
  },
  delete: async (_req: Request, res: Response) => {
    await productSetService.delete(res.locals.params.id)
    res.status(204).end()
  },
}
