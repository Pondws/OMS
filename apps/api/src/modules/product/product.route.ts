import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { productController } from "./product.controller"
import { productBodySchema } from "./product.schema"

export const productRouter = Router()

productRouter.post("/", validate({ body: productBodySchema }), productController.create)
