import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { idParamsSchema } from "../../shared/schemas/params.schema"
import { updateStatusSchema } from "../../shared/schemas/status"
import { productController } from "./product.controller"
import {
  getProductsQuerySchema,
  productBodySchema,
  updateProductBodySchema,
} from "./product.schema"

export const productRouter = Router()

productRouter.get("/", validate({ query: getProductsQuerySchema }), productController.getAll)
productRouter.get("/:id", validate({ params: idParamsSchema }), productController.getById)
productRouter.post("/", validate({ body: productBodySchema }), productController.create)
productRouter.put(
  "/:id",
  validate({ params: idParamsSchema, body: updateProductBodySchema }),
  productController.update,
)
productRouter.patch(
  "/:id/status",
  validate({ params: idParamsSchema, body: updateStatusSchema }),
  productController.updateStatus,
)
productRouter.delete("/:id", validate({ params: idParamsSchema }), productController.delete)
