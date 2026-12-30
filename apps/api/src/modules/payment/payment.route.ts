import { Router } from "express"

import { requirePermission } from "../../middlewares/require-permission"
import { validate } from "../../middlewares/validate"
import { idParamsSchema } from "../../shared/schemas/params.schema"
import { paymentController } from "./payment.controller"
import { paymentSchema } from "./payment.schema"

export const paymentRouter = Router()

const canManage = requirePermission("payment", "manage")
const params = idParamsSchema

paymentRouter.get("/", validate({ query: paymentSchema.get }), paymentController.getAll)
// ต้องอยู่ก่อน /:id ไม่งั้น "counts" จะถูกอ่านเป็น id
paymentRouter.get("/counts", paymentController.getCounts)
paymentRouter.get("/:id", validate({ params }), paymentController.getById)
paymentRouter.post("/", validate({ body: paymentSchema.receive }), paymentController.receive)
paymentRouter.post(
  "/refunds",
  canManage,
  validate({ body: paymentSchema.refund }),
  paymentController.refund,
)
paymentRouter.post(
  "/:id/confirm",
  validate({ params, body: paymentSchema.confirm }),
  paymentController.confirm,
)
paymentRouter.post(
  "/:id/reject",
  validate({ params, body: paymentSchema.reason }),
  paymentController.reject,
)
paymentRouter.post(
  "/:id/void",
  canManage,
  validate({ params, body: paymentSchema.reason }),
  paymentController.void,
)
