import { Box, Boxes, Layers, LayoutGrid, Package, Puzzle, Tag, User, Warehouse } from "lucide-react"

export const LAYOUT_OPTIONS = [
  {
    label: "",
    menus: [
      {
        id: "dashboard",
        title: "Dashboard",
        url: "/dashboard",
        icon: LayoutGrid,
      },
      {
        id: "product-group",
        title: "สินค้า",
        icon: Box,
        items: [
          {
            id: "product",
            title: "สินค้า",
            url: "/products",
            icon: Package,
          },
          {
            id: "product-variant",
            title: "ตัวเลือกสินค้า",
            url: "/products/attributes",
            icon: Puzzle,
          },
          {
            id: "product-tag",
            title: "แท็กสินค้า",
            url: "/products/tags",
            icon: Tag,
          },
          {
            id: "product-category",
            title: "หมวดหมู่สินค้า",
            url: "/products/categories",
            icon: Layers,
          },
        ],
      },
      {
        id: "inventory-group",
        title: "คลังสินค้า",
        icon: Warehouse,
        items: [
          {
            id: "inventory",
            title: "สต็อกสินค้า",
            url: "/inventory",
            icon: Boxes,
          },
        ],
      },
      {
        id: "user",
        title: "ผู้ใช้งาน",
        url: "/user",
        icon: User,
      },
    ],
  },
]
