import { Request, Response } from "express"

import { inventoryService } from "./inventory.service"

export const inventoryController = {
  getAll: async (_req: Request, res: Response) => {
    const { data, meta } = await inventoryService.getAll(res.locals.query)
    res.json({ data, meta })
  },
  getMovements: async (_req: Request, res: Response) => {
    const { data, meta, filteredSku } = await inventoryService.getMovements(res.locals.query)
    res.json({ data, meta, filteredSku })
  },
  getById: async (_req: Request, res: Response) => {
    const data = await inventoryService.getById(res.locals.params.id)
    res.json({ data })
  },
  adjust: async (req: Request, res: Response) => {
    const data = await inventoryService.adjust(req.user!.id, req.body)
    res.status(201).json({ data })
  },
}
