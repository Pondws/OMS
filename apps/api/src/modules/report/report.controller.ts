import { Request, Response } from "express"

import { getPaymentReport } from "./payment-report"
import { getProductReport } from "./product-report"
import { getSalesReport } from "./sales-report"

export const reportController = {
  getSales: async (_req: Request, res: Response) => {
    const data = await getSalesReport(res.locals.query)
    res.json({ data })
  },

  getPayments: async (_req: Request, res: Response) => {
    const data = await getPaymentReport(res.locals.query)
    res.json({ data })
  },

  getProducts: async (_req: Request, res: Response) => {
    const data = await getProductReport(res.locals.query)
    res.json({ data })
  },
}
