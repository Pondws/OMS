import { Router } from "express"

import { authenticate } from "./middlewares/auth.middleware"
import { requirePermission } from "./middlewares/require-permission"
import { customerAddressRouter, customerRouter } from "./modules/customer/customer.route"
import { inventoryRouter } from "./modules/inventory/inventory.route"
import { meController } from "./modules/me/me.controller"
import { orderFilesRouter } from "./modules/order-files/order-files.route"
import { orderRouter } from "./modules/order/order.route"
import { paymentRouter } from "./modules/payment/payment.route"
import { productCategoryRouter } from "./modules/product-category/product-category.route"
import { productSetRouter } from "./modules/product-set/product-set.route"
import { productTagRouter } from "./modules/product-tag/product-tag.route"
import { productRouter } from "./modules/product/product.route"
import { productionRouter } from "./modules/production/production.route"
import { reportRouter } from "./modules/report/report.route"
import { staffRouter } from "./modules/staff/staff.route"
import { uploadImageRouter } from "./modules/upload-image/upload-image.route"
import { variantAttributeRouter } from "./modules/variant-attribute/variant-attribute.route"
import { Feature, PermissionLevel } from "./permissions"

export const routes = Router()

// ทุก route ที่อยู่ใต้บรรทัดนี้ต้องล็อกอิน
routes.use(authenticate)

routes.get("/me", meController)

/** router ใหม่ต้องเพิ่มที่นี่ เพื่อให้ตรวจสิทธิ์ทุก route */
export const featureRouters: {
  path: string
  feature: Feature
  router: Router
  writeLevel?: PermissionLevel
  deleteLevel?: PermissionLevel
}[] = [
  { path: "/upload-image", feature: "product", router: uploadImageRouter },
  { path: "/product-categories", feature: "product", router: productCategoryRouter },
  { path: "/product-tags", feature: "product", router: productTagRouter },
  { path: "/variant-attributes", feature: "product", router: variantAttributeRouter },
  { path: "/products", feature: "product", router: productRouter },
  { path: "/product-sets", feature: "product", router: productSetRouter },
  { path: "/inventory", feature: "inventory", router: inventoryRouter },
  { path: "/order-files", feature: "order", router: orderFilesRouter },
  { path: "/orders", feature: "order", router: orderRouter },
  { path: "/production", feature: "production", router: productionRouter },
  { path: "/payments", feature: "payment", router: paymentRouter },
  { path: "/reports", feature: "report", router: reportRouter },
  // ต้องอยู่ก่อน /customers ไม่งั้นการลบที่อยู่จะถูกตรวจด้วยระดับของการลบลูกค้า
  {
    path: "/customers/:id/addresses",
    feature: "customer",
    router: customerAddressRouter,
    deleteLevel: "edit",
  },
  { path: "/customers", feature: "customer", router: customerRouter },
  // การแก้ที่นี่คือการแจกสิทธิ์ ระดับแก้ไขจึงไม่พอ
  { path: "/staff", feature: "staff", router: staffRouter, writeLevel: "manage" },
]

for (const { path, feature, router, writeLevel, deleteLevel } of featureRouters) {
  routes.use(path, requirePermission(feature, writeLevel, deleteLevel), router)
}
