import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { idParamsSchema } from "../../shared/schemas/params.schema"
import { updateStatusSchema } from "../../shared/schemas/status"
import { variantAttributeController } from "./variant-attribute.controller"
import { variantAttributeSchema } from "./variant-attribute.schema"

export const variantAttributeRouter = Router()

variantAttributeRouter.post(
  "/",
  validate({ body: variantAttributeSchema.create }),
  variantAttributeController.create,
)
variantAttributeRouter.get(
  "/",
  validate({ query: variantAttributeSchema.get }),
  variantAttributeController.getAll,
)
variantAttributeRouter.get(
  "/options",
  validate({ query: variantAttributeSchema.getOptions }),
  variantAttributeController.getOptions,
)
variantAttributeRouter.get(
  "/:id",
  validate({ params: idParamsSchema }),
  variantAttributeController.getById,
)
variantAttributeRouter.put(
  "/:id",
  validate({ params: idParamsSchema, body: variantAttributeSchema.update }),
  variantAttributeController.update,
)
variantAttributeRouter.patch(
  "/:id/status",
  validate({ params: idParamsSchema, body: updateStatusSchema }),
  variantAttributeController.updateStatus,
)
variantAttributeRouter.delete(
  "/:id",
  validate({ params: idParamsSchema }),
  variantAttributeController.delete,
)
