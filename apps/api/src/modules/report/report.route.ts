import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { reportController } from "./report.controller"
import { reportSchema } from "./report.schema"

export const reportRouter = Router()

reportRouter.get("/sales", validate({ query: reportSchema.range }), reportController.getSales)
reportRouter.get("/payments", validate({ query: reportSchema.range }), reportController.getPayments)
reportRouter.get("/products", validate({ query: reportSchema.range }), reportController.getProducts)
