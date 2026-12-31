import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import type { Prisma } from "../generated/prisma/client"
import { customerSort } from "../src/modules/customer/customer.sort"
import { inventorySort, movementSort } from "../src/modules/inventory/inventory.sort"
import { orderSort } from "../src/modules/order/order.sort"
import { paymentSort } from "../src/modules/payment/payment.sort"
import { productCategorySort } from "../src/modules/product-category/product-category.sort"
import { productTagSort } from "../src/modules/product-tag/product-tag.sort"
import { productSort } from "../src/modules/product/product.sort"
import { staffSort } from "../src/modules/staff/staff.sort"
import { variantAttributeSort } from "../src/modules/variant-attribute/variant-attribute.sort"
import { login, prisma, resetShop } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
type Query = Record<string, unknown>
type Row = Record<string, unknown> & { id: string }

const LISTS = {
  customers: customerSort,
  products: productSort,
  "product-categories": productCategorySort,
  "product-tags": productTagSort,
  "variant-attributes": variantAttributeSort,
  inventory: inventorySort,
  "inventory/movements": movementSort,
  orders: orderSort,
  payments: paymentSort,
}
type List = keyof typeof LISTS

let admin: Session

beforeAll(async () => {
  admin = await login()
})
beforeEach(resetShop)

const list = async (path: List, query: Query = {}) =>
  (await admin.agent.get(`/api/v1/${path}`).query(query).expect(200)).body as {
    data: Row[]
    meta: { total: number }
  }

/** ค่าในคอลัมน์ตามลำดับที่ API ตอบ อ่านจากคำตอบ จึงตรวจได้ว่าเรียงตรงกับค่าที่ตารางแสดง */
const column = async (path: List, sortBy: string, pick: (row: Row) => unknown, sortDir = "asc") =>
  (await list(path, { sortBy, sortDir })).data.map(pick)

const at = (minute: number) => new Date(Date.UTC(2026, 11, 1, 0, minute))

const createCategory = (name: string, data: Partial<Prisma.ProductCategoryCreateInput> = {}) =>
  prisma.productCategory.create({ data: { name, ...data } })

type SkuInput = Omit<Prisma.ProductSkuCreateWithoutProductInput, "sku" | "price"> & {
  sku?: string
  price?: string
}
const createProduct = (
  name: string,
  categoryId: string,
  skus: SkuInput[] = [],
  data: Partial<Prisma.ProductUncheckedCreateInput> = {},
) =>
  prisma.product.create({
    data: {
      name,
      slug: randomUUID(),
      categoryId,
      skus: { create: skus.map((sku) => ({ sku: randomUUID(), price: "100", ...sku })) },
      ...data,
    },
    include: { skus: true },
  })

const createOrder = (data: Partial<Prisma.OrderUncheckedCreateInput> = {}) =>
  prisma.order.create({
    data: {
      requestId: randomUUID(),
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: at(0),
      itemsTotal: data.total ?? "100",
      total: "100",
      createdById: admin.userId,
      ...data,
    },
  })

describe.each(Object.entries(LISTS) as [List, object][])("GET /%s", (path, columns) => {
  it.each(Object.keys(columns))("รับ sortBy=%s ทั้งสองทิศ", async (sortBy) => {
    await list(path, { sortBy })
    await list(path, { sortBy, sortDir: "desc" })
  })

  it.each<Query>([
    { sortBy: "id" },
    { sortBy: "constructor" },
    { sortBy: "name; DROP TABLE product" },
    { sortBy: Object.keys(columns)[0], sortDir: "DESC NULLS FIRST" },
    { sortBy: Object.keys(columns) },
  ])("ไม่รับ %o", async (query) => {
    await admin.agent.get(`/api/v1/${path}`).query(query).expect(400)
  })
})

/** ทุกรายการสร้าง 7 แถวที่สถานะซ้ำกัน */
const seedTies: Record<List, () => Promise<unknown>> = {
  customers: () =>
    prisma.customer.createMany({
      data: Array.from({ length: 7 }, (_, i) => ({ name: "สมใจ", phone: `08000000${i}0` })),
    }),
  products: async () => {
    const { id } = await createCategory("เค้ก")
    for (let i = 0; i < 7; i++) await createProduct("เค้ก", id)
  },
  "product-categories": () =>
    prisma.productCategory.createMany({
      data: Array.from({ length: 7 }, (_, i) => ({ name: `หมวด ${i}` })),
    }),
  "product-tags": () =>
    prisma.productTag.createMany({
      data: Array.from({ length: 7 }, (_, i) => ({ name: `แท็ก ${i}`, createdAt: at(0) })),
    }),
  "variant-attributes": () =>
    prisma.variantAttribute.createMany({
      data: Array.from({ length: 7 }, (_, i) => ({ name: `แบบ ${i}`, createdAt: at(0) })),
    }),
  inventory: async () => {
    const { id } = await createCategory("เค้ก")
    await createProduct("เค้ก", id, Array(7).fill({}))
  },
  "inventory/movements": async () => {
    const { id } = await createCategory("เค้ก")
    const { skus } = await createProduct("เค้ก", id, [{}])
    await prisma.stockMovement.createMany({
      data: Array(7).fill({
        skuId: skus[0].id,
        delta: 1,
        stockAfter: 1,
        reason: "SALE",
        createdAt: at(0),
      }),
    })
  },
  orders: async () => {
    for (let i = 0; i < 7; i++) await createOrder()
  },
  payments: async () => {
    const { id } = await createOrder()
    for (let i = 0; i < 7; i++) await createPayment(id, { createdAt: at(0) })
  },
}
const TIED_COLUMN: Record<List, string> = {
  customers: "orderCount",
  products: "totalStock",
  "product-categories": "productCount",
  "product-tags": "productCount",
  "variant-attributes": "optionCount",
  inventory: "stockStatus",
  "inventory/movements": "reason",
  orders: "paymentStatus",
  payments: "amount",
}

const createPayment = (orderId: string, data: Partial<Prisma.PaymentUncheckedCreateInput> = {}) =>
  prisma.payment.create({
    data: {
      requestId: randomUUID(),
      orderId,
      kind: "RECEIPT",
      method: "CASH",
      status: "CONFIRMED",
      amount: "100",
      createdById: admin.userId,
      ...data,
    },
  })

it.each(Object.keys(LISTS) as List[])(
  "%s ค่าที่เท่ากันคงลำดับเริ่มต้น และไม่ซ้ำหรือหายข้ามหน้า",
  async (path) => {
    await seedTies[path]()
    const defaultIds = (await list(path)).data.map(({ id }) => id)
    expect(defaultIds).toHaveLength(7)

    for (const sort of [{}, { sortBy: TIED_COLUMN[path] }]) {
      for (const sortDir of ["asc", "desc"]) {
        const ids = []
        for (const page of [1, 2, 3]) {
          const { data, meta } = await list(path, { ...sort, sortDir, page, limit: 3 })
          ids.push(...data.map(({ id }) => id))
          expect(meta.total).toBe(7)
        }
        expect(ids).toEqual(defaultIds)
      }
    }
  },
)

describe("ลูกค้า", () => {
  const nameOf = (row: Row) => row.name

  it("ชื่อเรียงตามพจนานุกรมไทย สระหน้าไม่ทำให้ไปอยู่ท้าย", async () => {
    const names = ["แอน", "สมใจ", "เกด", "กานดา", "ขวัญ", "anna", "Bob"]
    await prisma.customer.createMany({
      data: names.map((name, i) => ({ name, phone: `080000000${i}` })),
    })
    const sorted = ["กานดา", "เกด", "ขวัญ", "สมใจ", "แอน", "anna", "Bob"]
    expect(await column("customers", "name", nameOf)).toEqual(sorted)
    expect(await column("customers", "name", nameOf, "desc")).toEqual(sorted.toReversed())
  })

  it("ยอดที่คำนวณไม่นับออเดอร์ที่ยกเลิก และค่าว่างอยู่ท้ายทั้งสองทิศ", async () => {
    const add = async (
      name: string,
      phone: string,
      orders: Parameters<typeof createOrder>[0][],
    ) => {
      const customer = await prisma.customer.create({
        data: { name, phone, email: orders.length ? `${phone}@example.com` : null },
      })
      for (const order of orders) await createOrder({ customerId: customer.id, ...order })
    }
    await add("ก", "0800000001", [{ total: "1000", createdAt: at(1) }])
    await add("ข", "0800000002", [
      { total: "90", createdAt: at(2) },
      { total: "80", createdAt: at(3) },
      { total: "99999", status: "CANCELLED", createdAt: at(9) },
    ])
    await add("ค", "0800000003", [])

    const by = (sortBy: string, sortDir?: string) => column("customers", sortBy, nameOf, sortDir)
    expect(await by("orderCount")).toEqual(["ค", "ก", "ข"])
    expect(await by("totalSpent")).toEqual(["ค", "ข", "ก"])
    expect(await by("totalSpent", "desc")).toEqual(["ก", "ข", "ค"])
    expect(await by("lastOrderedAt")).toEqual(["ก", "ข", "ค"])
    expect(await by("lastOrderedAt", "desc")).toEqual(["ข", "ก", "ค"])
    expect(await by("email", "desc")).toEqual(["ข", "ก", "ค"])
  })

  it("เรียงพร้อมคำค้น และไม่แสดงคนที่ลบแล้ว", async () => {
    await prisma.customer.createMany({
      data: [
        { name: "สมศรี", phone: "0800000001" },
        { name: "สมใจ", phone: "0800000002" },
        { name: "มานี", phone: "0800000003" },
        { name: "สมลบ", deletedAt: new Date() },
      ],
    })
    const { data, meta } = await list("customers", { search: "สม", sortBy: "name", limit: 1 })
    expect(data.map(nameOf)).toEqual(["สมใจ"])
    expect(meta.total).toBe(2)
  })
})

it("สินค้าเรียงตรงกับค่าที่แสดง ซึ่งนับเฉพาะ SKU ที่เปิดขายถ้ามี", async () => {
  const [cake, bread] = [await createCategory("เค้ก"), await createCategory("ขนมปัง")]
  // ถ้านับ SKU ที่ปิดหรือลบแล้วด้วย ลำดับจะต่างจากนี้
  await createProduct("ก", cake.id, [
    { price: "500", stock: 5 },
    { price: "1", stock: 900, status: "INACTIVE" },
    { price: "1", stock: 900, deletedAt: new Date() },
  ])
  await createProduct("ข", bread.id, [{ price: "90", stock: 40, status: "INACTIVE" }])
  await createProduct("ค", cake.id, [], { status: "INACTIVE" })
  await createProduct("ง", cake.id, [{ price: "200", stock: 2 }, { price: "300", stock: 1 }, {}])

  const by = (sortBy: string, sortDir?: string) =>
    column("products", sortBy, ({ name }) => name, sortDir)
  expect(await by("minPrice")).toEqual(["ข", "ง", "ก", "ค"])
  expect(await by("minPrice", "desc")).toEqual(["ก", "ง", "ข", "ค"])
  expect(await by("totalStock")).toEqual(["ค", "ง", "ก", "ข"])
  expect(await by("skuCount")).toEqual(["ค", "ข", "ก", "ง"])
  expect((await by("category"))[0]).toBe("ข")
  expect((await by("status", "desc"))[0]).toBe("ค")

  for (const key of ["minPrice", "totalStock", "skuCount"]) {
    const values = await column("products", key, (row) => row[key])
    const numbers = values.filter((value) => value !== null).map(Number)
    expect(numbers).toEqual(numbers.toSorted((a, b) => a - b))
  }
})

it("หมวดหมู่เรียงด้วยจำนวนที่รวมหมวดย่อย หมวดหลักอยู่ท้ายเมื่อเรียงตามที่อยู่ และปุ่มย้ายยังถูก", async () => {
  const main = await createCategory("ของหวาน", { sortOrder: 1 })
  const empty = await createCategory("ว่าง", { sortOrder: 2, slug: "empty" })
  const child = await createCategory("เค้ก", { parent: { connect: { id: main.id } } })
  const other = await createCategory("ลูกของว่าง", { parent: { connect: { id: empty.id } } })
  await createProduct("ก", child.id)
  await createProduct("ข", main.id)
  await createProduct("ค", other.id, [], { deletedAt: new Date() })

  const by = (sortBy: string, sortDir?: string) =>
    column("product-categories", sortBy, ({ name }) => name, sortDir)
  expect(await by("productCount", "desc")).toEqual(["ของหวาน", "เค้ก", "ว่าง", "ลูกของว่าง"])
  expect(await by("parent")).toEqual(["เค้ก", "ลูกของว่าง", "ของหวาน", "ว่าง"])
  expect(await by("parent", "desc")).toEqual(["ลูกของว่าง", "เค้ก", "ของหวาน", "ว่าง"])
  expect((await by("slug", "desc"))[0]).toBe("ว่าง")

  const { data } = await list("product-categories", { sortBy: "name", sortDir: "desc" })
  expect(data.find(({ name }) => name === "ของหวาน")).toMatchObject({
    isFirst: true,
    isLast: false,
  })
})

it("แท็กและคุณลักษณะเรียงด้วยจำนวนสินค้าที่ยังไม่ลบ", async () => {
  const category = await createCategory("เค้ก")
  const products = [
    await createProduct("ก", category.id),
    await createProduct("ข", category.id, [], { deletedAt: new Date() }),
    await createProduct("ค", category.id, [], { deletedAt: new Date() }),
  ]
  const seed = async (name: string, used: typeof products, options: number) => {
    await prisma.productTag.create({
      data: { name, products: { connect: used.map(({ id }) => ({ id })) } },
    })
    await prisma.variantAttribute.create({
      data: {
        name,
        code: options ? name.toUpperCase() : null,
        productAttributes: { create: used.map(({ id }) => ({ productId: id })) },
        options: { create: Array.from({ length: options }, (_, i) => ({ name: `${i}` })) },
      },
    })
  }
  await seed("a", products.slice(1), 3)
  await seed("b", products.slice(0, 1), 0)

  const nameOf = (row: Row) => row.name
  expect(await column("product-tags", "productCount", nameOf)).toEqual(["a", "b"])
  expect(await column("variant-attributes", "productCount", nameOf)).toEqual(["a", "b"])
  expect(await column("variant-attributes", "optionCount", nameOf)).toEqual(["b", "a"])
  expect(await column("variant-attributes", "code", nameOf, "desc")).toEqual(["a", "b"])
})

it("สต็อกเรียงสถานะจากหมดไปมี และสถานะขายดูสถานะสินค้าด้วย", async () => {
  const { id } = await createCategory("เค้ก")
  await createProduct("ก", id, [
    { sku: "FULL", stock: 6 },
    { sku: "LOW", stock: 5 },
    { sku: "OUT", stock: 0 },
  ])
  await createProduct("ข", id, [{ sku: "CLOSED", stock: 900 }], { status: "INACTIVE" })

  const by = (sortBy: string, pick: string, sortDir?: string) =>
    column("inventory", sortBy, (row) => row[pick], sortDir)
  expect(await by("stockStatus", "stockStatus")).toEqual([
    "OUT_OF_STOCK",
    "LOW_STOCK",
    "IN_STOCK",
    "IN_STOCK",
  ])
  expect((await by("status", "sku", "desc"))[0]).toBe("CLOSED")
  expect(await by("stock", "sku", "desc")).toEqual(["CLOSED", "FULL", "LOW", "OUT"])
  expect(await by("sku", "sku")).toEqual(["CLOSED", "FULL", "LOW", "OUT"])
})

it("ประวัติสต็อกเรียงตามจำนวน ประเภท ผู้ทำ และ SKU ที่ลบแล้ว พร้อมตัวกรอง", async () => {
  const { id } = await createCategory("เค้ก")
  const live = await createProduct("เค้ก", id, [{ sku: "LIVE" }])
  const deleted = await createProduct("ขนม", id, [{ sku: "GONE" }], { deletedAt: new Date() })
  const add = (
    skuId: string,
    delta: number,
    data: Partial<Prisma.StockMovementUncheckedCreateInput>,
  ) =>
    prisma.stockMovement.create({
      data: { skuId, delta, stockAfter: 10 + delta, reason: "SALE", ...data },
    })
  await add(live.skus[0].id, -3, { createdById: admin.userId })
  await add(live.skus[0].id, 5, { reason: "RESTOCK", createdById: randomUUID() })
  await add(deleted.skus[0].id, 1, { reason: "DAMAGED" })

  const by = (sortBy: string, sortDir?: string, query: Query = {}) =>
    list("inventory/movements", { sortBy, sortDir, ...query }).then(({ data }) =>
      data.map(({ delta }) => delta),
    )
  expect(await by("delta")).toEqual([-3, 1, 5])
  expect(await by("stockAfter", "desc")).toEqual([5, 1, -3])
  expect(await by("reason")).toEqual([5, -3, 1])
  expect((await by("createdBy"))[0]).toBe(-3)
  expect((await by("createdBy", "desc"))[0]).toBe(-3)
  expect((await by("skuStatus", "desc"))[0]).toBe(1)
  expect((await by("product"))[0]).toBe(1)
  expect(await by("delta", "desc", { skuId: live.skus[0].id })).toEqual([5, -3])
  expect(await by("delta", "desc", { reason: "SALE" })).toEqual([-3])
})

it("ออเดอร์เรียงสถานะตามขั้นตอนงาน สถานะเงินจากยังไม่จ่าย และชื่อว่างอยู่ท้าย", async () => {
  await createOrder({ status: "CANCELLED", customerName: "เกด", total: "9" })
  await createOrder({ status: "READY", customerName: "ขวัญ", receivedAmount: "100" })
  await createOrder({ status: "PENDING", customerName: "กานดา", total: "1000" })
  await createOrder({ status: "IN_PRODUCTION", receivedAmount: "50" })
  await createOrder({
    status: "CONFIRMED",
    customerName: "มานี",
    receivedAmount: "100",
    refundedAmount: "100",
  })

  const by = (sortBy: string, sortDir?: string) =>
    column("orders", sortBy, (row) => row[sortBy], sortDir)
  expect(await by("status")).toEqual([
    "PENDING",
    "CONFIRMED",
    "IN_PRODUCTION",
    "READY",
    "CANCELLED",
  ])
  expect(await by("paymentStatus")).toEqual(["UNPAID", "UNPAID", "PARTIAL", "PAID", "REFUNDED"])
  expect(await by("customerName")).toEqual(["กานดา", "เกด", "ขวัญ", "มานี", null])
  expect(await by("customerName", "desc")).toEqual(["มานี", "ขวัญ", "เกด", "กานดา", null])
  expect(await by("total")).toEqual(["9.00", "100.00", "100.00", "100.00", "1000.00"])
})

it("รายการเงินเรียงยอดคืนเป็นลบเหมือนที่แสดง และยอดรวมไม่เปลี่ยนตามการเรียง", async () => {
  const named = await createOrder({ customerName: "สมใจ" })
  const unnamed = await createOrder()
  await createPayment(named.id, { amount: "50", status: "VOIDED", createdAt: at(1) })
  await createPayment(named.id, { amount: "900", kind: "REFUND", createdAt: at(2) })
  await createPayment(unnamed.id, { amount: "200", status: "PENDING", createdAt: at(3) })
  await createPayment(unnamed.id, { amount: "1000", method: "TRANSFER", createdAt: at(4) })

  const by = (sortBy: string, sortDir?: string) =>
    column("payments", sortBy, ({ amount }) => amount, sortDir)
  expect(await by("amount")).toEqual(["900.00", "50.00", "200.00", "1000.00"])
  expect(await by("createdAt")).toEqual(["50.00", "900.00", "200.00", "1000.00"])
  expect(await by("status")).toEqual(["200.00", "1000.00", "900.00", "50.00"])
  expect(await by("customerName", "desc")).toEqual(["900.00", "50.00", "1000.00", "200.00"])
  expect((await by("kind", "desc"))[0]).toBe("900.00")
  expect((await by("method", "desc"))[0]).toBe("1000.00")
  expect((await by("orderNumber"))[0]).toBe("900.00")

  const { data } = await list("payments", { view: "pending", sortBy: "amount" })
  expect(data).toHaveLength(1)
  expect(await list("payments", { sortBy: "amount", limit: 1 })).toMatchObject({
    totals: { received: "1000.00", refunded: "900.00" },
  })
})

describe("เรียงหลายคอลัมน์", () => {
  const seedStaff = async () => {
    await prisma.user.deleteMany({ where: { id: { not: admin.userId } } })
    await prisma.user.createMany({
      data: Array.from({ length: 7 }, (_, i) => ({
        name: "พนักงาน",
        email: `sort-${i}@example.com`,
        createdAt: at(0),
      })),
    })
  }
  const ALL_LISTS = [
    ...(Object.keys(LISTS) as List[]).map((path) => [path, LISTS[path], seedTies[path]] as const),
    ["staff", staffSort, seedStaff] as const,
  ]

  const rows = async (path: string, query: Query) =>
    (await admin.agent.get(`/api/v1/${path}`).query(query).expect(200)).body.data as Row[]
  const idsOf = async (path: string, query: Query) => (await rows(path, query)).map(({ id }) => id)

  describe.each(ALL_LISTS)("GET /%s", (path, columns, seed) => {
    const keys = Object.keys(columns)
    const [first, second] = keys

    it("เรียงทุกคอลัมน์พร้อมกันได้ และไม่ซ้ำหรือหายข้ามหน้า", async () => {
      await seed()
      const everyId = (await idsOf(path, {})).toSorted()
      expect(everyId).toHaveLength(7)

      const mixed = keys.map((_, i) => (i % 2 ? "asc" : "desc"))
      for (const sortDir of [undefined, mixed.join(",")]) {
        const sort = { sortBy: keys.join(","), sortDir }
        const ids = []
        for (const page of [1, 2, 3]) ids.push(...(await idsOf(path, { ...sort, page, limit: 3 })))
        expect(ids).toEqual(await idsOf(path, sort))
        expect(ids.toSorted()).toEqual(everyId)
      }
    })

    it.each<Query>([
      { sortBy: `${first},id` },
      { sortBy: `${first},` },
      { sortBy: "" },
      { sortBy: `${first},${first}` },
      { sortBy: `${first},${second},${first}`, sortDir: "asc,asc,desc" },
      { sortBy: `${first},${second}`, sortDir: "desc" },
      { sortBy: first, sortDir: "desc,asc" },
      { sortBy: `${first},${second}`, sortDir: "asc,up" },
      { sortBy: `${first},${second}`, sortDir: "asc," },
      { sortBy: `${first},${second}`, sortDir: ["asc", "desc"] },
    ])("ไม่รับ %o", async (query) => {
      await admin.agent.get(`/api/v1/${path}`).query(query).expect(400)
    })
  })

  it("คอลัมน์หลังเรียงเฉพาะแถวที่คอลัมน์ก่อนหน้าเท่ากัน แต่ละคอลัมน์มีทิศของตัวเอง", async () => {
    const add = async (
      label: string,
      status: "PENDING" | "READY",
      fulfillment: "PICKUP" | "DELIVERY",
      total: string,
    ) => {
      const { id } = await createOrder({
        status,
        fulfillment,
        total,
        // ฐานข้อมูลบังคับเมื่อจัดส่ง
        recipientName: "สมใจ",
        recipientPhone: "0800000000",
        address: "1 ถนนสุขุมวิท",
      })
      return [id, label] as const
    }
    const labels = new Map([
      await add("a", "READY", "PICKUP", "100"),
      await add("b", "PENDING", "DELIVERY", "300"),
      await add("c", "PENDING", "PICKUP", "200"),
      await add("d", "READY", "DELIVERY", "100"),
      await add("e", "PENDING", "PICKUP", "300"),
      await add("f", "READY", "PICKUP", "300"),
    ])
    const order = async (sortBy: string, sortDir?: string) =>
      (await idsOf("orders", { sortBy, sortDir })).map((id) => labels.get(id)).join("")

    expect(await order("status,total", "asc,desc")).toBe("becfad")
    expect(await order("status,total", "desc,asc")).toBe("adfcbe")
    expect(await order("status,total")).toBe("cbeadf")
    expect(await order("total,status", "desc,asc")).toBe("befcad")
    expect(await order("status,fulfillment,total", "asc,desc,asc")).toBe("bcedaf")
    expect(await order("status,fulfillment,total", "desc,asc,desc")).toBe("fadecb")
  })

  it("คอลัมน์ที่มีตัวตัดสินไม่ซ้ำ ไม่ทำให้คอลัมน์ที่อยู่หลังไม่มีผล", async () => {
    for (const total of ["200", "300", "100"]) await createOrder({ total })
    const { id: orderId } = await createOrder({ total: "50", dueAt: at(1) })
    for (const amount of ["20", "30", "10"]) {
      await createPayment(orderId, { amount, createdAt: at(0) })
    }
    const { id } = await createCategory("เค้ก")
    const { skus } = await createProduct("เค้ก", id, [{}])
    await prisma.stockMovement.createMany({
      data: [2, 3, 1].map((delta) => ({
        skuId: skus[0].id,
        delta,
        stockAfter: 9,
        reason: "SALE" as const,
        createdAt: at(0),
      })),
    })
    const values = async (path: string, key: string, sortBy: string, sortDir: string) =>
      (await rows(path, { sortBy, sortDir })).map((row) => Number(row[key]))

    const totals = (sortDir: string) => values("orders", "total", "dueAt,total", sortDir)
    expect(await totals("asc,asc")).toEqual([100, 200, 300, 50])
    expect(await totals("desc,desc")).toEqual([50, 300, 200, 100])
    const amounts = (sortDir: string) => values("payments", "amount", "createdAt,amount", sortDir)
    expect(await amounts("asc,asc")).toEqual([10, 20, 30])
    expect(await amounts("asc,desc")).toEqual([30, 20, 10])
    const deltas = (sortDir: string) =>
      values("inventory/movements", "delta", "createdAt,delta", sortDir)
    expect(await deltas("desc,asc")).toEqual([1, 2, 3])
    expect(await deltas("desc,desc")).toEqual([3, 2, 1])
  })

  it.each([
    ["orders", "dueAt", "desc", "status"],
    ["payments", "createdAt", "asc", "amount"],
    ["inventory/movements", "createdAt", "asc", "reason"],
  ] as const)(
    "%s ค่าของ %s ที่เท่ากันยังกลับลำดับตามทิศ %s แม้มีคอลัมน์อื่นที่เท่ากันต่อท้าย",
    async (path, sortBy, sortDir, tied) => {
      await seedTies[path]()
      const reversed = (await idsOf(path, {})).toReversed()
      expect(await idsOf(path, { sortBy, sortDir })).toEqual(reversed)
      const levels = { sortBy: `${sortBy},${tied}`, sortDir: `${sortDir},asc` }
      expect(await idsOf(path, levels)).toEqual(reversed)
    },
  )
})
