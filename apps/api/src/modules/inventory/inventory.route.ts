import { Router } from "express"
import { inventoryController } from "./inventory.controller"

export const inventoryRouter = Router()

inventoryRouter.get( "/", inventoryController.getAll)
inventoryRouter.get("/:id", inventoryController.getById)
inventoryRouter.post("/adjustments", inventoryController.adjust)
