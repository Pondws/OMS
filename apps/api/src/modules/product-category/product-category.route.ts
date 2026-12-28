import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { getSearchOptionsSchema } from "../../shared/schemas/get-search-options"
import { idParamsSchema } from "../../shared/schemas/params.schema"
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
  validate({ query: getSearchOptionsSchema }),
  productCategoryController.getOptions,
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
productCategoryRouter.delete(
  "/:id",
  validate({ params: idParamsSchema }),
  productCategoryController.delete,
)
