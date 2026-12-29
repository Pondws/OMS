import { Request, Response } from "express"

import { productService } from "./product.service"

export const productController = {
  getAll: async (_req: Request, res: Response) => {
    const { data, meta } = await productService.getAll(res.locals.query)
    res.json({ data, meta })
  },
  getById: async (_req: Request, res: Response) => {
    const data = await productService.getById(res.locals.params.id)
    res.json({ data })
  },
  create: async (req: Request, res: Response) => {
    const data = await productService.create(req.user!.id, req.body)
    res.status(201).json({ data })
  },
  update: async (req: Request, res: Response) => {
    const data = await productService.update(req.user!.id, res.locals.params.id, req.body)
    res.json({ data })
  },
  updateStatus: async (req: Request, res: Response) => {
    const data = await productService.updateStatus(res.locals.params.id, req.body)
    res.json({ data })
  },
  delete: async (_req: Request, res: Response) => {
    await productService.delete(res.locals.params.id)
    res.status(204).end()
  },
}
