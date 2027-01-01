import {
  Box,
  Boxes,
  CalendarClock,
  ChartColumn,
  ChefHat,
  ClipboardList,
  Contact,
  ContactRound,
  History,
  Layers,
  LayoutDashboard,
  Package,
  Puzzle,
  ShoppingBag,
  Tag,
  UserCog,
  Users,
  Wallet,
  Warehouse,
} from "lucide-react"

import { MODULE_PAGES } from "@/lib/module-pages"
import { hasPermission, type Feature, type Permissions } from "@/lib/permissions"

const toItem = (page: { name: string; path: string; feature: Feature }) => ({
  title: page.name,
  url: page.path,
  feature: page.feature,
})

export const SIDEBAR_MENUS = [
  {
    id: "dashboard-group",
    title: "แดชบอร์ด",
    icon: LayoutDashboard,
    items: [{ ...toItem(MODULE_PAGES.dashboard), icon: LayoutDashboard }],
  },
  {
    id: "order-group",
    title: "ออเดอร์",
    icon: ShoppingBag,
    items: [
      { ...toItem(MODULE_PAGES.order), icon: ClipboardList },
      { ...toItem(MODULE_PAGES.production), icon: ChefHat },
      { ...toItem(MODULE_PAGES.schedule), icon: CalendarClock },
      { ...toItem(MODULE_PAGES.payment), icon: Wallet },
    ],
  },
  {
    id: "customer-group",
    title: "ลูกค้า",
    icon: Contact,
    items: [{ ...toItem(MODULE_PAGES.customer), icon: ContactRound }],
  },
  {
    id: "product-group",
    title: "สินค้า",
    icon: Box,
    items: [
      { ...toItem(MODULE_PAGES.product), icon: Package },
      { ...toItem(MODULE_PAGES.attribute), icon: Puzzle },
      { ...toItem(MODULE_PAGES.tag), icon: Tag },
      { ...toItem(MODULE_PAGES.category), icon: Layers },
    ],
  },
  {
    id: "inventory-group",
    title: "คลังสินค้า",
    icon: Warehouse,
    items: [
      { ...toItem(MODULE_PAGES.inventory), icon: Boxes },
      { ...toItem(MODULE_PAGES.movement), icon: History },
    ],
  },
  {
    id: "report-group",
    title: "รายงาน",
    icon: ChartColumn,
    items: [{ ...toItem(MODULE_PAGES.salesReport), icon: ChartColumn }],
  },
  {
    id: "staff-group",
    title: "พนักงาน",
    icon: Users,
    items: [{ ...toItem(MODULE_PAGES.staff), icon: UserCog }],
  },
]

export type SidebarMenuGroupItem = (typeof SIDEBAR_MENUS)[number]

export const getVisibleMenus = (permissions: Permissions | undefined) =>
  SIDEBAR_MENUS.map((menu) => ({
    ...menu,
    items: menu.items.filter((item) => hasPermission(permissions, item.feature, "view")),
  })).filter((menu) => menu.items.length > 0)

export const MENU_URLS = SIDEBAR_MENUS.flatMap((menu) => menu.items).map((item) => item.url)
