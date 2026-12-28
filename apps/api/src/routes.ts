import { Router } from "express"
import { authenticate } from "./middlewares/auth.middleware"

import productTagRoute from "./modules/product-tag/product-tag.route"
import productCategoryRoute from "./modules/product-category/product-category.route"
import productVariantRoute from "./modules/product-variant/product-variant.route"
import productRoute from "./modules/product/product.route"
import uploadImageRoute from "./modules/upload-image/upload-image.route"
import { inventoryRouter } from "./modules/inventory/inventory.route"

export const routes = Router()

// ทุก route ที่อยู่ใต้บรรทัดนี้ต้องล็อกอิน
routes.use(authenticate)

routes.use("/", uploadImageRoute)
routes.use("/product-categories", productCategoryRoute)
routes.use("/product-tags", productTagRoute)
routes.use("/product-variants", productVariantRoute)
routes.use("/products", productRoute)
routes.use("/inventory", inventoryRouter)
