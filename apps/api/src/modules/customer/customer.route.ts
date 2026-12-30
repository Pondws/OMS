import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { idParamsSchema } from "../../shared/schemas/params.schema"
import { customerAddressController } from "./customer-address.controller"
import { customerController } from "./customer.controller"
import { customerSchema } from "./customer.schema"

export const customerRouter = Router()

customerRouter.get("/", validate({ query: customerSchema.get }), customerController.getAll)
customerRouter.get("/:id", validate({ params: idParamsSchema }), customerController.getById)
customerRouter.post("/", validate({ body: customerSchema.create }), customerController.create)
customerRouter.put(
  "/:id",
  validate({ params: idParamsSchema, body: customerSchema.update }),
  customerController.update,
)
customerRouter.get(
  "/:id/open-money",
  validate({ params: idParamsSchema }),
  customerController.getOpenMoney,
)
customerRouter.delete(
  "/:id",
  validate({ params: idParamsSchema, body: customerSchema.delete }),
  customerController.delete,
)

/** แยก router เพราะลบที่อยู่ใช้แค่ระดับแก้ไข ส่วนลบลูกค้าต้องเป็นระดับจัดการ */
export const customerAddressRouter = Router({ mergeParams: true })

customerAddressRouter.post(
  "/",
  validate({ params: idParamsSchema, body: customerSchema.address }),
  customerAddressController.create,
)
customerAddressRouter.put(
  "/:addressId",
  validate({ params: customerSchema.addressParams, body: customerSchema.address }),
  customerAddressController.update,
)
customerAddressRouter.patch(
  "/:addressId/default",
  validate({ params: customerSchema.addressParams }),
  customerAddressController.setDefault,
)
customerAddressRouter.delete(
  "/:addressId",
  validate({ params: customerSchema.addressParams }),
  customerAddressController.delete,
)
