import { Request, Response } from "express"

import { variantAttributeService } from "./variant-attribute.service"

export const variantAttributeController = {
  create: async (req: Request, res: Response) => {
    const data = await variantAttributeService.create(req.body)
    res.status(201).json({ data })
  },
  getAll: async (_req: Request, res: Response) => {
    const { data, meta } = await variantAttributeService.getAll(res.locals.query)
    res.json({ data, meta })
  },
  getById: async (_req: Request, res: Response) => {
    const data = await variantAttributeService.getById(res.locals.params.id)
    res.json({ data })
  },
  getOptions: async (_req: Request, res: Response) => {
    const data = await variantAttributeService.getOptions(res.locals.query)
    res.json({ data })
  },
  update: async (req: Request, res: Response) => {
    const data = await variantAttributeService.update(res.locals.params.id, req.body)
    res.json({ data })
  },
  updateStatus: async (req: Request, res: Response) => {
    const data = await variantAttributeService.updateStatus(res.locals.params.id, req.body)
    res.json({ data })
  },
  delete: async (_req: Request, res: Response) => {
    await variantAttributeService.delete(res.locals.params.id)
    res.status(204).end()
  },
}
