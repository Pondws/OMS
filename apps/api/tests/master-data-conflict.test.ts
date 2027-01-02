import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import { login, prisma, resetShop } from "./helpers/db"

const STALE = { message: "มีคนแก้ไขรายการนี้ไปแล้ว กรุณาโหลดใหม่", code: "STALE" }

type Item = { id: string; name: string; updatedAt: string }

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

describe.each([
  {
    path: "/api/v1/product-categories",
    extra: { slug: "a" },
    setUpdatedAt: (id: string, updatedAt: Date) =>
      prisma.productCategory.update({ where: { id }, data: { updatedAt } }),
  },
  {
    path: "/api/v1/product-tags",
    extra: {},
    setUpdatedAt: (id: string, updatedAt: Date) =>
      prisma.productTag.update({ where: { id }, data: { updatedAt } }),
  },
])("แก้ $path พร้อมกันสองคน", ({ path, extra, setUpdatedAt }) => {
  const create = async (): Promise<Item> =>
    (
      await agent
        .post(path)
        .send({ name: "เดิม", ...extra })
        .expect(201)
    ).body.data
  const put = ({ id, updatedAt }: Item, body: object = {}) =>
    agent.put(`${path}/${id}`).send({ name: "เดิม", ...extra, updatedAt, ...body })
  const setStatus = ({ id }: Item) =>
    agent.patch(`${path}/${id}/status`).send({ status: "INACTIVE" })
  const detailOf = async ({ id }: Item) => (await agent.get(`${path}/${id}`).expect(200)).body.data

  it("คนที่โหลดไว้ก่อนได้ 409 และไม่ทับของที่บันทึกไปแล้ว", async () => {
    const item = await create()
    await put(item, { name: "คนแรก" }).expect(200)

    const res = await put(item, { name: "คนที่สอง" }).expect(409)

    expect(res.body).toEqual(STALE)
    expect((await detailOf(item)).name).toBe("คนแรก")
  })

  it("ใช้ updatedAt จากคำตอบบันทึกต่อได้เลย", async () => {
    const first = await put(await create(), { name: "ครั้งแรก" }).expect(200)
    await put(first.body.data, { name: "ครั้งที่สอง" }).expect(200)
  })

  it("เปลี่ยนสถานะจากรายการแล้ว ฟอร์มที่เปิดค้างไว้ได้ 409 จึงไม่ทับสถานะ", async () => {
    const item = await create()
    await setStatus(item).expect(200)

    expect((await put(item, { status: "ACTIVE" }).expect(409)).body).toEqual(STALE)
    expect((await detailOf(item)).status).toBe("INACTIVE")
  })

  it("บันทึกพร้อมกันสำเร็จแค่คำขอเดียว", async () => {
    const item = await create()
    const results = await Promise.all(["ก", "ข", "ค"].map((name) => put(item, { name })))
    expect(results.map(({ status }) => status).sort()).toEqual([200, 409, 409])
  })

  it("updatedAt เพิ่มขึ้นเสมอ แม้ค่าเดิมจะล้ำเวลาของเครื่องที่บันทึก", async () => {
    const item = await create()
    const ahead = new Date(Date.now() + 60_000)
    await setUpdatedAt(item.id, ahead)

    const saved = await put({ ...item, updatedAt: ahead.toISOString() }).expect(200)
    const afterSave = Date.parse(saved.body.data.updatedAt)
    expect(afterSave).toBeGreaterThan(ahead.getTime())

    const closed = await setStatus(item).expect(200)
    expect(Date.parse(closed.body.data.updatedAt)).toBeGreaterThan(afterSave)
  })

  it.each([undefined, null, "", "เมื่อวาน"])("updatedAt %j ตอบ 400", async (updatedAt) => {
    const res = await put(await create(), { updatedAt }).expect(400)
    expect(res.body.errors).toEqual([expect.objectContaining({ field: "updatedAt" })])
  })
})
