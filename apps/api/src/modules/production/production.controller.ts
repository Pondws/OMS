import { Request, Response } from "express"

import { productionService } from "./production.service"

export const productionController = {
  getAll: async (_req: Request, res: Response) => {
    const { data, meta } = await productionService.getAll(res.locals.query)
    res.json({ data, meta })
  },
  getById: async (req: Request, res: Response) => {
    const data = await productionService.getById(req.user!.role, res.locals.params.id)
    res.json({ data })
  },
  changeStatus: async (req: Request, res: Response) => {
    const data = await productionService.changeStatus(req.user!, res.locals.params.id, req.body)
    res.json({ data })
  },
}
