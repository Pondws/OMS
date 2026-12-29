import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { idParamsSchema } from "../../shared/schemas/params.schema"
import { inventoryController } from "./inventory.controller"
import {
  adjustmentStock,
  getInventoryQuerySchema,
  getMovementsQuerySchema,
} from "./inventory.schema"

export const inventoryRouter = Router()

inventoryRouter.get("/", validate({ query: getInventoryQuerySchema }), inventoryController.getAll)
// ต้องอยู่ก่อน /:id ไม่งั้น "movements" จะถูกอ่านเป็น id
inventoryRouter.get(
  "/movements",
  validate({ query: getMovementsQuerySchema }),
  inventoryController.getMovements,
)
inventoryRouter.get("/:id", validate({ params: idParamsSchema }), inventoryController.getById)
inventoryRouter.post(
  "/adjustments",
  validate({ body: adjustmentStock }),
  inventoryController.adjust,
)
