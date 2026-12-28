import { Request, Response } from "express"

import { productService } from "./product.service"

export const productController = {
  create: async (req: Request, res: Response) => {
    const data = await productService.create(req.user!.id, req.body)
    res.status(201).json({ data })
  },
}
