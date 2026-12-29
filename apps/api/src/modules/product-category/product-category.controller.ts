import { Request, Response } from "express"

import { productCategoryService } from "./product-category.service"

export const productCategoryController = {
  create: async (req: Request, res: Response) => {
    const data = await productCategoryService.create(req.body)
    res.status(201).json({ data })
  },
  getAll: async (_req: Request, res: Response) => {
    const { data, meta } = await productCategoryService.getAll(res.locals.query)
    res.json({ data, meta })
  },
  getById: async (_req: Request, res: Response) => {
    const data = await productCategoryService.getById(res.locals.params.id)
    res.json({ data })
  },
  getOptions: async (_req: Request, res: Response) => {
    const data = await productCategoryService.getOptions(res.locals.query)
    res.json({ data })
  },
  getParentOptions: async (_req: Request, res: Response) => {
    const data = await productCategoryService.getParentOptions(res.locals.query)
    res.json({ data })
  },
  update: async (req: Request, res: Response) => {
    const data = await productCategoryService.update(res.locals.params.id, req.body)
    res.json({ data })
  },
  updateStatus: async (req: Request, res: Response) => {
    const data = await productCategoryService.updateStatus(res.locals.params.id, req.body)
    res.json({ data })
  },
  move: async (req: Request, res: Response) => {
    const data = await productCategoryService.move(res.locals.params.id, req.body)
    res.json({ data })
  },
  delete: async (_req: Request, res: Response) => {
    await productCategoryService.delete(res.locals.params.id, res.locals.query)
    res.status(204).end()
  },
}
