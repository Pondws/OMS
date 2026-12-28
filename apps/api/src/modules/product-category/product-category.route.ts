import { Router } from "express"
import productCategoryController from "./product-category.controller"

const router = Router()

router.post("/", productCategoryController.create)
router.get("/", productCategoryController.getAll)
router.get("/options", productCategoryController.getOptions)
router.get("/:id", productCategoryController.getById)
router.put("/:id", productCategoryController.update)
router.delete("/:id", productCategoryController.delete)

export default router
