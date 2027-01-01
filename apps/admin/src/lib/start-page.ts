import { MODULE_PAGES } from "./module-pages"
import { hasPermission, type Permissions } from "./permissions"

/** ใช้เมื่อจะพาไปหน้าแรก หน้านี้รอสิทธิ์จาก `/me` แล้วเลือกปลายทางให้ */
export const START_PATH = "/"

export const getStartPage = (permissions: Permissions) => {
  const page = [MODULE_PAGES.dashboard, MODULE_PAGES.production].find(({ feature }) =>
    hasPermission(permissions, feature, "view"),
  )
  return (page ?? MODULE_PAGES.inventory).path
}
