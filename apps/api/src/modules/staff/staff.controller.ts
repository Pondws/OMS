import { Request, Response } from "express"

import { staffService } from "./staff.service"

export const staffController = {
  getAll: async (req: Request, res: Response) => {
    const { data, meta, rolePermissions } = await staffService.getAll(
      req.user!.id,
      res.locals.query,
    )
    res.json({ data, meta, rolePermissions })
  },
  updateRole: async (req: Request, res: Response) => {
    const data = await staffService.updateRole(req.user!.id, res.locals.params.id, req.body)
    res.json({ data })
  },
  updateStatus: async (req: Request, res: Response) => {
    const data = await staffService.updateStatus(req.user!.id, res.locals.params.id, req.body)
    res.json({ data })
  },
}
