import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { idParamsSchema } from "../../shared/schemas/params.schema"
import { inventoryController } from "./inventory.controller"
import { adjustmentStock, getInventoryQuerySchema } from "./inventory.schema"

export const inventoryRouter = Router()

inventoryRouter.get("/", validate({ query: getInventoryQuerySchema }), inventoryController.getAll)
inventoryRouter.get("/:id", validate({ params: idParamsSchema }), inventoryController.getById)
inventoryRouter.post(
  "/adjustments",
  validate({ body: adjustmentStock }),
  inventoryController.adjust,
)
