import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { idParamsSchema } from "../../shared/schemas/params.schema"
import { updateStatusSchema } from "../../shared/schemas/status"
import { staffController } from "./staff.controller"
import { getStaffQuerySchema, updateRoleSchema } from "./staff.schema"

export const staffRouter = Router()

staffRouter.get("/", validate({ query: getStaffQuerySchema }), staffController.getAll)
staffRouter.patch(
  "/:id/role",
  validate({ params: idParamsSchema, body: updateRoleSchema }),
  staffController.updateRole,
)
staffRouter.patch(
  "/:id/status",
  validate({ params: idParamsSchema, body: updateStatusSchema }),
  staffController.updateStatus,
)
