import { Request, Response } from "express"

import { customerAddressService } from "./customer-address.service"

export const customerAddressController = {
  create: async (req: Request, res: Response) => {
    const data = await customerAddressService.create(res.locals.params.id, req.body)
    res.status(201).json({ data })
  },
  update: async (req: Request, res: Response) => {
    const data = await customerAddressService.update(res.locals.params, req.body)
    res.json({ data })
  },
  setDefault: async (_req: Request, res: Response) => {
    const data = await customerAddressService.setDefault(res.locals.params)
    res.json({ data })
  },
  delete: async (_req: Request, res: Response) => {
    await customerAddressService.delete(res.locals.params)
    res.status(204).end()
  },
}
