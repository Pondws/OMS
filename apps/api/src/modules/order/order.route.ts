import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { getSearchOptionsSchema } from "../../shared/schemas/get-search-options"
import { idParamsSchema } from "../../shared/schemas/params.schema"
import { orderController } from "./order.controller"
import { orderSchema } from "./order.schema"

export const orderRouter = Router()

orderRouter.get("/", validate({ query: orderSchema.get }), orderController.getAll)
// path ที่ตายตัวต้องอยู่ก่อน /:id ไม่งั้นจะถูกอ่านเป็น id
orderRouter.get("/counts", orderController.getCounts)
orderRouter.get("/schedule", validate({ query: orderSchema.schedule }), orderController.getSchedule)
orderRouter.get(
  "/sellable-skus",
  validate({ query: getSearchOptionsSchema }),
  orderController.getSellableSkus,
)
orderRouter.get(
  "/sellable-sets",
  validate({ query: getSearchOptionsSchema }),
  orderController.getSellableSets,
)
orderRouter.get(
  "/sellable-sets/:id",
  validate({ params: idParamsSchema }),
  orderController.getSellableSet,
)
orderRouter.get("/:id", validate({ params: idParamsSchema }), orderController.getById)
orderRouter.post("/", validate({ body: orderSchema.create }), orderController.create)
orderRouter.put(
  "/:id",
  validate({ params: idParamsSchema, body: orderSchema.update }),
  orderController.update,
)
orderRouter.post(
  "/:id/notes",
  validate({ params: idParamsSchema, body: orderSchema.note }),
  orderController.addNote,
)
orderRouter.post(
  "/:id/status",
  validate({ params: idParamsSchema, body: orderSchema.changeStatus }),
  orderController.changeStatus,
)
orderRouter.post(
  "/:id/reschedule",
  validate({ params: idParamsSchema, body: orderSchema.reschedule }),
  orderController.reschedule,
)
orderRouter.delete(
  "/:id/personal-data",
  validate({ params: idParamsSchema, body: orderSchema.erase }),
  orderController.erasePersonalData,
)
