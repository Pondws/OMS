import { Box, Boxes, History, Layers, Package, Puzzle, Tag, Warehouse } from "lucide-react"

import { MODULE_PAGES } from "@/lib/module-pages"

const toItem = (page: { name: string; path: string }) => ({ title: page.name, url: page.path })

export const SIDEBAR_MENUS = [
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
]

export type SidebarMenuGroupItem = (typeof SIDEBAR_MENUS)[number]

export const MENU_URLS = SIDEBAR_MENUS.flatMap((menu) => menu.items).map((item) => item.url)
