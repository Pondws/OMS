import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { getSearchOptionsSchema } from "../../shared/schemas/get-search-options"
import { idParamsSchema } from "../../shared/schemas/params.schema"
import { updateStatusSchema } from "../../shared/schemas/status"
import { productTagController } from "./product-tag.controller"
import { productTagSchema } from "./product-tag.schema"

export const productTagRouter = Router()

productTagRouter.post("/", validate({ body: productTagSchema.create }), productTagController.create)
productTagRouter.get("/", validate({ query: productTagSchema.get }), productTagController.getAll)
productTagRouter.get(
  "/options",
  validate({ query: getSearchOptionsSchema }),
  productTagController.getOptions,
)
productTagRouter.get("/:id", validate({ params: idParamsSchema }), productTagController.getById)
productTagRouter.put(
  "/:id",
  validate({ params: idParamsSchema, body: productTagSchema.update }),
  productTagController.update,
)
productTagRouter.patch(
  "/:id/status",
  validate({ params: idParamsSchema, body: updateStatusSchema }),
  productTagController.updateStatus,
)
productTagRouter.delete(
  "/:id",
  validate({ params: idParamsSchema, query: productTagSchema.delete }),
  productTagController.delete,
)
