import { Router } from "express"
import productTagController from "./product-tag.controller"

const router = Router()

router.post("/", productTagController.create)
router.get("/", productTagController.getAll)
router.get("/options", productTagController.getOptions)
router.get("/:id", productTagController.getById)
router.put("/:id", productTagController.update)
router.delete("/:id", productTagController.delete)

export default router
