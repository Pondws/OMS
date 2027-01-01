import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { getSearchOptionsSchema } from "../../shared/schemas/get-search-options"
import { idParamsSchema } from "../../shared/schemas/params.schema"
import { updateStatusSchema } from "../../shared/schemas/status"
import { productCategoryController } from "./product-category.controller"
import { productCategorySchema } from "./product-category.schema"

export const productCategoryRouter = Router()

productCategoryRouter.post(
  "/",
  validate({ body: productCategorySchema.create }),
  productCategoryController.create,
)
productCategoryRouter.get(
  "/",
  validate({ query: productCategorySchema.get }),
  productCategoryController.getAll,
)
productCategoryRouter.get(
  "/options",
  validate({ query: productCategorySchema.getOptions }),
  productCategoryController.getOptions,
)
productCategoryRouter.get(
  "/parent-options",
  validate({ query: getSearchOptionsSchema }),
  productCategoryController.getParentOptions,
)
productCategoryRouter.get(
  "/:id",
  validate({ params: idParamsSchema }),
  productCategoryController.getById,
)
productCategoryRouter.put(
  "/:id",
  validate({ params: idParamsSchema, body: productCategorySchema.update }),
  productCategoryController.update,
)
productCategoryRouter.patch(
  "/:id/status",
  validate({ params: idParamsSchema, body: updateStatusSchema }),
  productCategoryController.updateStatus,
)
productCategoryRouter.patch(
  "/:id/move",
  validate({ params: idParamsSchema, body: productCategorySchema.move }),
  productCategoryController.move,
)
productCategoryRouter.delete(
  "/:id",
  validate({ params: idParamsSchema, query: productCategorySchema.delete }),
  productCategoryController.delete,
)
