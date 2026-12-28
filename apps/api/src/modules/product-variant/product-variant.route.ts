import { Router } from "express"
import productVariantController from "./product-variant.controller"

const router = Router()

router.post("/", productVariantController.create)
router.get("/", productVariantController.getAll)
router.get("/options", productVariantController.getOptions)
router.get("/:id", productVariantController.getById)
// router.put("/:id", authenticate, productCategoryController.update)
// router.delete("/:id", authenticate, productCategoryController.delete)

export default router
