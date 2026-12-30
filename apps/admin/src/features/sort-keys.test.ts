import { expect, it, vi } from "vitest"

import { customerColumns } from "./customer/customer.columns"
import { CUSTOMER_SORTS } from "./customer/customer.const"
import { inventoryColumns } from "./inventory/inventory.columns"
import { INVENTORY_SORTS, MOVEMENT_SORTS } from "./inventory/inventory.const"
import { movementColumns } from "./inventory/movement.columns"
import { customerOrderColumns, orderColumns } from "./order/order.columns"
import { ORDER_SORTS } from "./order/order.const"
import { paymentColumns } from "./payment/payment.columns"
import { PAYMENT_SORTS } from "./payment/payment.const"
import { productCategoryColumns } from "./product-category/product-category.columns"
import { PRODUCT_CATEGORY_SORTS } from "./product-category/product-category.const"
import { productTagColumns } from "./product-tag/product-tag.columns"
import { PRODUCT_TAG_SORTS } from "./product-tag/product-tag.const"
import { productListColumns } from "./product/product-list.columns"
import { PRODUCT_SORTS } from "./product/product.const"
import { staffColumns } from "./staff/staff.columns"
import { STAFF_SORTS } from "./staff/staff.const"
import { variantAttributeColumns } from "./variant-attribute/variant-attribute.columns"
import { VARIANT_ATTRIBUTE_SORTS } from "./variant-attribute/variant-attribute.const"

type Column = { id?: string; accessorKey?: PropertyKey }

const actions = {
  canEdit: true,
  canDelete: true,
  onEdit: vi.fn(),
  onToggleStatus: vi.fn(),
  onDelete: vi.fn(),
}

const staffActions = {
  getLockReason: vi.fn(),
  onChangeRole: vi.fn(),
  onClose: vi.fn(),
  onReopen: vi.fn(),
}

const idsOf = (columns: readonly object[]) =>
  columns.map((column) => {
    const { id, accessorKey } = column as Column
    return id ?? accessorKey
  })

// ถ้า id ไม่ตรง หัวคอลัมน์จะกดเรียงไม่ได้โดยไม่มี error
it.each<[string, readonly object[], readonly string[]]>([
  ["ลูกค้า", customerColumns, CUSTOMER_SORTS],
  ["สินค้า", productListColumns(actions), PRODUCT_SORTS],
  ["หมวดหมู่", productCategoryColumns(actions, vi.fn(), false), PRODUCT_CATEGORY_SORTS],
  ["แท็ก", productTagColumns(actions), PRODUCT_TAG_SORTS],
  ["คุณลักษณะ", variantAttributeColumns(actions), VARIANT_ATTRIBUTE_SORTS],
  ["สต็อก", inventoryColumns, INVENTORY_SORTS],
  ["ประวัติสต็อก", movementColumns, MOVEMENT_SORTS],
  ["ออเดอร์", orderColumns, ORDER_SORTS],
  ["รายการเงิน", paymentColumns(vi.fn()), PAYMENT_SORTS],
  ["พนักงาน", staffColumns(staffActions), STAFF_SORTS],
])("%s ทุกคอลัมน์ที่เรียงได้มีอยู่ในตาราง", (_name, columns, keys) => {
  expect(idsOf(columns)).toEqual(expect.arrayContaining([...keys]))
})

it("ประวัติออเดอร์ของลูกค้าไม่มีคอลัมน์ลูกค้า คอลัมน์อื่นเรียงได้เหมือนกัน", () => {
  const ids = idsOf(customerOrderColumns)
  expect(ORDER_SORTS.filter((key) => !ids.includes(key))).toEqual(["customerName"])
})
