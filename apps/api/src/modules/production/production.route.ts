import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { idParamsSchema } from "../../shared/schemas/params.schema"
import { productionController } from "./production.controller"
import { productionSchema } from "./production.schema"

export const productionRouter = Router()

productionRouter.get(
  "/orders",
  validate({ query: productionSchema.get }),
  productionController.getAll,
)
productionRouter.get(
  "/orders/:id",
  validate({ params: idParamsSchema }),
  productionController.getById,
)
productionRouter.post(
  "/orders/:id/status",
  validate({ params: idParamsSchema, body: productionSchema.changeStatus }),
  productionController.changeStatus,
)
