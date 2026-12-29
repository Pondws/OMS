import { Router } from "express"

import { validate } from "../../middlewares/validate"
import { productController } from "./product.controller"
import { getProductsQuerySchema, productBodySchema } from "./product.schema"

export const productRouter = Router()

productRouter.get("/", validate({ query: getProductsQuerySchema }), productController.getAll)
productRouter.post("/", validate({ body: productBodySchema }), productController.create)
