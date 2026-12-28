import { Request, Response } from "express"
import { productVariantService } from "./product-variant.service"

export const productVariantController = {
  create: async (req: Request, res: Response) => {
    const data = await productVariantService.create(req.body)
    res.status(201).json({ data })
  },
  getAll: async (_req: Request, res: Response) => {
    const { data, meta } = await productVariantService.getAll(res.locals.query)
    res.json({ data, meta })
  },
  getById: async (_req: Request, res: Response) => {
    const data = await productVariantService.getById(res.locals.params.id)
    res.json({ data })
  },
  getOptions: async (_req: Request, res: Response) => {
    const data = await productVariantService.getOptions(res.locals.query)
    res.json({ data })
  },
}
