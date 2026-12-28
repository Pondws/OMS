import { Request, Response } from "express"

import { productTagService } from "./product-tag.service"

export const productTagController = {
  create: async (req: Request, res: Response) => {
    const data = await productTagService.create(req.body)
    res.status(201).json({ data })
  },
  getAll: async (_req: Request, res: Response) => {
    const { data, meta } = await productTagService.getAll(res.locals.query)
    res.json({ data, meta })
  },
  getById: async (_req: Request, res: Response) => {
    const data = await productTagService.getById(res.locals.params.id)
    res.json({ data })
  },
  getOptions: async (_req: Request, res: Response) => {
    const data = await productTagService.getOptions(res.locals.query)
    res.json({ data })
  },
  update: async (req: Request, res: Response) => {
    const data = await productTagService.update(res.locals.params.id, req.body)
    res.json({ data })
  },
  updateStatus: async (req: Request, res: Response) => {
    const data = await productTagService.updateStatus(res.locals.params.id, req.body)
    res.json({ data })
  },
  delete: async (_req: Request, res: Response) => {
    await productTagService.delete(res.locals.params.id, res.locals.query)
    res.status(204).end()
  },
}
