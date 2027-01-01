import { Request, Response } from "express"

import { getSalesReport } from "./sales-report"

export const reportController = {
  getSales: async (_req: Request, res: Response) => {
    const data = await getSalesReport(res.locals.query)
    res.json({ data })
  },
}
