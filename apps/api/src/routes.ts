import { Router } from "express"

import { authenticate } from "./middlewares/auth.middleware"
import { inventoryRouter } from "./modules/inventory/inventory.route"
import { productCategoryRouter } from "./modules/product-category/product-category.route"
import { productTagRouter } from "./modules/product-tag/product-tag.route"
import { productRouter } from "./modules/product/product.route"
import { uploadImageRouter } from "./modules/upload-image/upload-image.route"
import { variantAttributeRouter } from "./modules/variant-attribute/variant-attribute.route"

export const routes = Router()

// ทุก route ที่อยู่ใต้บรรทัดนี้ต้องล็อกอิน
routes.use(authenticate)

routes.use("/", uploadImageRouter)
routes.use("/product-categories", productCategoryRouter)
routes.use("/product-tags", productTagRouter)
routes.use("/variant-attributes", variantAttributeRouter)
routes.use("/products", productRouter)
routes.use("/inventory", inventoryRouter)
