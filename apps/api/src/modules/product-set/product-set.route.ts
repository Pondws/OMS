import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { idParamsSchema } from "../../shared/schemas/params.schema"
import { updateStatusSchema } from "../../shared/schemas/status"
import { productSetController } from "./product-set.controller"
import { productSetSchema } from "./product-set.schema"

export const productSetRouter = Router()

productSetRouter.get("/", validate({ query: productSetSchema.get }), productSetController.getAll)
productSetRouter.get("/:id", validate({ params: idParamsSchema }), productSetController.getById)
productSetRouter.post("/", validate({ body: productSetSchema.create }), productSetController.create)
productSetRouter.put(
  "/:id",
  validate({ params: idParamsSchema, body: productSetSchema.update }),
  productSetController.update,
)
productSetRouter.patch(
  "/:id/status",
  validate({ params: idParamsSchema, body: updateStatusSchema }),
  productSetController.updateStatus,
)
productSetRouter.delete("/:id", validate({ params: idParamsSchema }), productSetController.delete)
