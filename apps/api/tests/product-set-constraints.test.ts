import { randomUUID } from "node:crypto"
import { beforeEach, describe, expect, it } from "vitest"

import type { Prisma } from "../generated/prisma/client"
import { createSku, errorOf, prisma, resetShop, setImagePath } from "./helpers/db"

beforeEach(resetShop)

const badRequest = (message: string) => ({ status: 400, message })
const conflict = (message: string) => ({ status: 409, message })
const deleteBlocked = { code: "P2003" }

const createSet = (data: Partial<Prisma.ProductSetUncheckedCreateInput> = {}) =>
  prisma.productSet.create({ data: { name: "เซ็ตปีใหม่", price: "590.00", ...data } })

const createGroup = async (data: Partial<Prisma.ProductSetGroupUncheckedCreateInput> = {}) => {
  const setId = data.setId ?? (await createSet({ name: randomUUID() })).id
  return prisma.productSetGroup.create({ data: { pickCount: 2, ...data, setId } })
}

const createItem = async (data: Partial<Prisma.OrderItemUncheckedCreateInput> = {}) => {
  const { id: orderId } = await prisma.order.create({
    data: {
      requestId: randomUUID(),
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: new Date("2027-01-15T09:00:00Z"),
      itemsTotal: "590.00",
      total: "590.00",
      createdById: randomUUID(),
    },
  })
  return prisma.orderItem.create({
    data: {
      orderId,
      type: "CUSTOM",
      name: "เค้กวันเกิด",
      unitPrice: "590.00",
      quantity: 1,
      ...data,
    },
  })
}

describe("product_set", () => {
  it.each([
    [{ name: " " }, "ชื่อต้องไม่ว่าง"],
    [{ price: "0" }, "ราคาต้องมากกว่า 0"],
    [{ price: "-1.00" }, "ราคาต้องมากกว่า 0"],
  ])("%j ถูกปฏิเสธ", async (data, message) => {
    expect(await errorOf(createSet(data))).toEqual(badRequest(message))
  })

  it("ชื่อซ้ำถูกปฏิเสธเฉพาะในกลุ่มที่ยังไม่ลบ แม้ต่างแค่ตัวพิมพ์", async () => {
    await createSet({ name: "Gift", deletedAt: new Date() })
    await createSet({ name: "Gift", deletedAt: new Date() })
    await createSet({ name: "Gift" })
    expect(await errorOf(createSet({ name: "GIFT" }))).toEqual(conflict("ชื่อนี้ถูกใช้แล้ว"))
  })

  it("รูปซ้ำถูกปฏิเสธ แต่ไม่มีรูปได้หลายเซ็ต", async () => {
    const imagePath = setImagePath()
    await createSet({ name: "ก", imagePath })
    expect(await errorOf(createSet({ name: "ข", imagePath }))).toEqual(
      conflict("รูปนี้ถูกใช้กับเซ็ตอื่นแล้ว กรุณาอัปโหลดใหม่"),
    )
    await createSet({ name: "ค" })
    await createSet({ name: "ง" })
  })
})

describe("product_set_group", () => {
  it.each([
    [{ pickCount: 0 }, "จำนวนที่ต้องเลือกต้องอยู่ระหว่าง 1–99 ชิ้น"],
    [{ pickCount: 100 }, "จำนวนที่ต้องเลือกต้องอยู่ระหว่าง 1–99 ชิ้น"],
    [{ maxPerOption: 0 }, "จำนวนที่เลือกซ้ำได้ต้องอยู่ระหว่าง 1 ถึงจำนวนที่ต้องเลือก"],
    [{ maxPerOption: 3 }, "จำนวนที่เลือกซ้ำได้ต้องอยู่ระหว่าง 1 ถึงจำนวนที่ต้องเลือก"],
  ])("%j ถูกปฏิเสธ", async (data, message) => {
    expect(await errorOf(createGroup(data))).toEqual(badRequest(message))
  })

  it("ค่าขอบบันทึกได้ และไม่จำกัดการซ้ำได้", async () => {
    await createGroup({ pickCount: 1, maxPerOption: 1 })
    await createGroup({ pickCount: 99, maxPerOption: 99 })
    await createGroup({ pickCount: 99, maxPerOption: null })
  })

  it("ชื่อซ้ำในเซ็ตเดียวกันไม่ได้ แต่ไม่มีชื่อได้หลายกลุ่ม", async () => {
    const [a, b] = [await createSet({ name: "ก" }), await createSet({ name: "ข" })]
    await createGroup({ setId: a.id, name: "คุกกี้" })
    await createGroup({ setId: b.id, name: "คุกกี้" })
    await createGroup({ setId: a.id })
    await createGroup({ setId: a.id })
    expect(await errorOf(createGroup({ setId: a.id, name: "คุกกี้" }))).toEqual(conflict("ชื่อนี้ถูกใช้แล้ว"))
  })
})

describe("product_set_option", () => {
  it.each([
    [{ extraPrice: "-0.01" }, "ราคาที่บวกต้องไม่ติดลบ"],
    [{ defaultQuantity: -1 }, "จำนวนเริ่มต้นต้องไม่ติดลบ"],
  ])("%j ถูกปฏิเสธ", async (data, message) => {
    const { id: skuId } = await createSku(1)
    const { id: groupId } = await createGroup()
    expect(
      await errorOf(prisma.productSetOption.create({ data: { groupId, skuId, ...data } })),
    ).toEqual(badRequest(message))
  })

  it("SKU ซ้ำในกลุ่มไม่ได้ แต่อยู่หลายกลุ่มได้ และค่าเริ่มต้นของฐานข้อมูลเป็น 0", async () => {
    const { id: skuId } = await createSku(1)
    const [a, b] = [await createGroup(), await createGroup()]
    for (const { id } of [a, b]) {
      await prisma.$executeRaw`
        INSERT INTO product_set_option (group_id, sku_id) VALUES (${id}::uuid, ${skuId}::uuid)
      `
    }
    const option = await prisma.productSetOption.findFirstOrThrow()
    expect([Number(option.extraPrice), option.defaultQuantity, option.sortOrder]).toEqual([0, 0, 0])
    expect(
      await errorOf(prisma.productSetOption.create({ data: { groupId: a.id, skuId } })),
    ).toMatchObject({ status: 409 })
  })

  it("ลบเซ็ตแล้วกลุ่มกับตัวเลือกถูกลบตาม แต่ลบ SKU ที่อยู่ในเซ็ตไม่ได้", async () => {
    const { id: skuId } = await createSku(1)
    const { id: groupId, setId } = await createGroup()
    await prisma.productSetOption.create({ data: { groupId, skuId } })

    await expect(prisma.productSku.delete({ where: { id: skuId } })).rejects.toMatchObject(
      deleteBlocked,
    )
    await prisma.productSet.delete({ where: { id: setId } })
    expect(await prisma.productSetGroup.count()).toBe(0)
    expect(await prisma.productSetOption.count()).toBe(0)
    await prisma.productSku.delete({ where: { id: skuId } })
  })
})

describe("order_item ที่เป็นเซ็ต", () => {
  it("มี set_id เมื่อเป็น SET เท่านั้น ส่วน SKU กับ CUSTOM บันทึกได้เหมือนเดิม", async () => {
    const { id: skuId } = await createSku(1)
    const { id: setId } = await createSet()
    const expected = badRequest("ข้อมูลไม่ถูกต้อง")

    expect(await errorOf(createItem({ type: "SET" }))).toEqual(expected)
    expect(await errorOf(createItem({ type: "CUSTOM", setId }))).toEqual(expected)
    expect(await errorOf(createItem({ type: "SKU", skuId, setId }))).toEqual(expected)
    expect(await errorOf(createItem({ type: "SET", setId, skuId }))).toEqual(expected)
    await createItem({ type: "SET", setId })
    await createItem({ type: "SKU", skuId })
    await createItem({ type: "CUSTOM" })
  })

  it("ลบแถวเซ็ตที่เคยขายไม่ได้", async () => {
    const { id } = await createSet()
    await createItem({ type: "SET", setId: id })
    await expect(prisma.productSet.delete({ where: { id } })).rejects.toMatchObject(deleteBlocked)
  })
})

describe("order_item_component", () => {
  const createComponent = async (
    data: Partial<Prisma.OrderItemComponentUncheckedCreateInput> = {},
  ) => {
    const { id: setId } = await createSet()
    const { id: itemId } = await createItem({ type: "SET", setId })
    const { id: skuId } = await createSku(1)
    return prisma.orderItemComponent.create({
      data: {
        itemId,
        skuId,
        name: "คุกกี้",
        skuCode: "CHOC-1",
        listPrice: "35.00",
        quantity: 4,
        ...data,
      },
    })
  }

  it.each([
    [{ quantity: 0 }, "จำนวนต้องมากกว่า 0"],
    [{ listPrice: "-0.01" }, "ราคาแยกชิ้นต้องไม่ติดลบ"],
    [{ extraPrice: "-0.01" }, "ราคาที่บวกต้องไม่ติดลบ"],
  ])("%j ถูกปฏิเสธ", async (data, message) => {
    expect(await errorOf(createComponent(data))).toEqual(badRequest(message))
  })

  it("ราคา 0 บันทึกได้", async () => {
    await createComponent({ listPrice: "0", extraPrice: "0" })
  })

  it("SKU ซ้ำในรายการเดียวได้ ลบ SKU ไม่ได้ และลบรายการแล้วถูกลบตาม", async () => {
    const { id: _, ...row } = await createComponent()
    await prisma.orderItemComponent.create({ data: row })

    await expect(prisma.productSku.delete({ where: { id: row.skuId } })).rejects.toMatchObject(
      deleteBlocked,
    )
    await prisma.orderItem.delete({ where: { id: row.itemId } })
    expect(await prisma.orderItemComponent.count()).toBe(0)
  })
})
