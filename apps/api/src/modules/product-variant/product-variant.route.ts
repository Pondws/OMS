import { Router } from "express"
import { validate } from "../../middlewares/validate"
import { idParamsSchema } from "../../shard/schemas/params.schema"
import { productVariantController } from "./product-variant.controller"
import { productVariantSchema } from "./product-variant.schema"

export const productVariantRouter = Router()

productVariantRouter.post(
  "/",
  validate({ body: productVariantSchema.create }),
  productVariantController.create,
)
productVariantRouter.get(
  "/",
  validate({ query: productVariantSchema.get }),
  productVariantController.getAll,
)
productVariantRouter.get(
  "/options",
  validate({ query: productVariantSchema.getOptions }),
  productVariantController.getOptions,
)
productVariantRouter.get(
  "/:id",
  validate({ params: idParamsSchema }),
  productVariantController.getById,
)
