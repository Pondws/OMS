import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import { imagePath, login, prisma, productBody, resetShop, ROUNDS_TIMEOUT } from "./helpers/db"

const PATH = "/api/v1/product-categories"
const ROUNDS = 8

type Agent = Awaited<ReturnType<typeof login>>["agent"]
type Item = { name: string; isFirst: boolean; isLast: boolean; productCount: number }

let agent: Agent

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

let lastSlug = 0
const slug = () => `category-${++lastSlug}`

const post = (name: string, parentId?: string | null) =>
  agent.post(PATH).send({ name, slug: slug(), parentId })
const add = async (name: string, parentId?: string | null): Promise<string> =>
  (await post(name, parentId).expect(201)).body.data.id
const sendPut = async (id: string, body: Record<string, unknown>) => {
  const current = await prisma.productCategory.findUnique({ where: { id } })
  const updatedAt = current?.updatedAt ?? new Date()
  return agent.put(`${PATH}/${id}`).send({ name: id, slug: slug(), updatedAt, ...body })
}
const put = async (id: string, body: Record<string, unknown>, status = 200) => {
  const res = await sendPut(id, body)
  expect(res.status).toBe(status)
  return res
}
const move = (id: string, direction: string) =>
  agent.patch(`${PATH}/${id}/move`).send({ direction })
const setStatus = (id: string, status: string) =>
  agent.patch(`${PATH}/${id}/status`).send({ status }).expect(200)

const list = async (query: object = {}) =>
  (await agent.get(PATH).query(query).expect(200)).body as {
    data: (Item & { id: string; parent: { id: string; name: string } | null })[]
    meta: { total: number; totalPages: number }
  }
const names = async (query?: object) => (await list(query)).data.map(({ name }) => name)
const options = async (search?: string, path = "options") =>
  (await agent.get(`${PATH}/${path}`).query({ search }).expect(200)).body.data as {
    value: string
    label: string
    status?: string
  }[]
const labels = async (search?: string) => (await options(search)).map(({ label }) => label)

const stored = (id: string) => prisma.productCategory.findUniqueOrThrow({ where: { id } })
const countThirdLevel = () =>
  prisma.productCategory.count({ where: { parent: { parentId: { not: null } } } })
const addProduct = (categoryId: string, deletedAt: Date | null = null) => {
  const name = randomUUID()
  return prisma.product.create({ data: { name, slug: name, categoryId, deletedAt } })
}

/** เค้ก (ผลไม้, ช็อกโกแลต), เบเกอรี (คุกกี้), ของขวัญ */
const seed = async () => {
  const cake = await add("เค้ก")
  const bakery = await add("เบเกอรี")
  const gift = await add("ของขวัญ")
  const fruit = await add("ผลไม้", cake)
  const cookie = await add("คุกกี้", bakery)
  const chocolate = await add("ช็อกโกแลต", cake)
  return { cake, bakery, gift, fruit, cookie, chocolate }
}
const SEEDED = ["เค้ก", "ผลไม้", "ช็อกโกแลต", "เบเกอรี", "คุกกี้", "ของขวัญ"]

describe("มีหมวดได้ 2 ชั้น", () => {
  it("สร้างและอ่านหมวดย่อยได้ ไม่ส่ง parentId คือหมวดหลัก", async () => {
    const cake = await add("เค้ก")
    const created = await post("ผลไม้", cake).expect(201)
    expect(created.body.data).toMatchObject({ parent: { id: cake, name: "เค้ก" }, childCount: 0 })

    const detail = await agent.get(`${PATH}/${cake}`).expect(200)
    expect(detail.body.data).toMatchObject({ parent: null, childCount: 1 })
  })

  it("หมวดหลักที่เป็นหมวดย่อยอยู่แล้วตอบ 409 ทั้งตอนสร้างและแก้ไข", async () => {
    const { fruit, gift } = await seed()
    const message = "หมวดที่เลือกเป็นหมวดย่อยอยู่แล้ว จึงเป็นหมวดหลักไม่ได้"

    expect((await post("ชั้น 3", fruit).expect(409)).body.message).toBe(message)
    const updated = await put(gift, { parentId: fruit }, 409)
    expect(updated.body).toEqual({ message, errors: [{ field: "parentId", message }] })
    expect((await stored(gift)).parentId).toBeNull()
  })

  it("หมวดที่มีหมวดย่อยเป็นหมวดย่อยไม่ได้", async () => {
    const { cake, gift } = await seed()
    const res = await put(cake, { parentId: gift }, 409)
    expect(res.body.message).toBe("หมวดนี้มีหมวดย่อยอยู่ จึงเป็นหมวดย่อยไม่ได้")
  })

  it("เป็นหมวดย่อยของตัวเองตอบ 400", async () => {
    const id = await add("เค้ก")
    const message = "หมวดหลักต้องไม่ใช่ตัวเอง"
    for (const [pathId, parentId] of [
      [id, id],
      [id, id.toUpperCase()],
      [id.toUpperCase(), id],
    ]) {
      const res = await put(pathId, { parentId }, 400)
      expect(res.body).toEqual({ message, errors: [{ field: "parentId", message }] })
    }
  })

  it("หมวดหลักที่ไม่มีจริงหรือ id ผิดตอบ 400", async () => {
    const id = await add("เค้ก")
    for (const parentId of [randomUUID(), "abc", ""]) {
      await post("ใหม่", parentId).expect(400)
      await put(id, { parentId }, 400)
    }
    await put(randomUUID(), { parentId: id }, 404)
  })
})

describe("เปลี่ยนหมวดหลัก", () => {
  it("ไปต่อท้ายกลุ่มใหม่ ส่ง null กลับเป็นหมวดหลักตัวสุดท้าย", async () => {
    const { cake, gift, fruit } = await seed()

    await put(gift, { name: "ของขวัญ", parentId: cake })
    expect(await names()).toEqual(["เค้ก", "ผลไม้", "ช็อกโกแลต", "ของขวัญ", "เบเกอรี", "คุกกี้"])

    await put(fruit, { name: "ผลไม้", parentId: null })
    expect(await names()).toEqual(["เค้ก", "ช็อกโกแลต", "ของขวัญ", "เบเกอรี", "คุกกี้", "ผลไม้"])
  })

  it("ไม่ส่ง parentId ส่งหมวดหลักเดิม หรือเปลี่ยนสถานะ อยู่ที่เดิมและลำดับเดิม", async () => {
    const { cake, fruit } = await seed()

    await put(fruit, { name: "ผลไม้" })
    await put(fruit, { name: "ผลไม้", parentId: cake })
    await put(fruit, { name: "ผลไม้", parentId: cake.toUpperCase() })
    await put(cake, { name: "เค้ก", parentId: null })
    await setStatus(fruit, "INACTIVE")
    await setStatus(cake, "INACTIVE")

    expect(await names()).toEqual(SEEDED)
  })
})

describe("GET /product-categories", () => {
  it("หมวดย่อยต่อจากหมวดหลัก พร้อมหมวดหลักและตำแหน่งในกลุ่ม", async () => {
    const { cake } = await seed()
    const { data } = await list()

    expect(data.map(({ name }) => name)).toEqual(SEEDED)
    expect(data.map(({ isFirst, isLast }) => [isFirst, isLast])).toEqual([
      [true, false],
      [true, false],
      [false, true],
      [false, false],
      [true, true],
      [false, true],
    ])
    expect(data[1]).toMatchObject({ parent: { id: cake, name: "เค้ก" }, childCount: 0 })
    expect(data[0]).toMatchObject({ parent: null, childCount: 2 })
  })

  it("แบ่งหน้าหลังเรียง โดย isFirst และ isLast เทียบกับทั้งกลุ่ม", async () => {
    await seed()
    const pages = await Promise.all([1, 2, 3, 4].map((page) => list({ page, limit: 2 })))

    expect(pages.flatMap(({ data }) => data.map(({ name }) => name))).toEqual(SEEDED)
    expect(pages[1].data[0]).toMatchObject({
      name: "ช็อกโกแลต",
      isFirst: false,
      parent: { name: "เค้ก" },
    })
    expect(pages[1].data[1]).toMatchObject({ name: "เบเกอรี", isLast: false })
    for (const { meta } of pages) expect(meta).toMatchObject({ total: 6, totalPages: 3 })
  })

  it("ตัวกรองแสดงเฉพาะแถวที่ตรง แต่ยังบอกหมวดหลักและตำแหน่งจริง", async () => {
    const { chocolate, bakery } = await seed()

    const byName = await list({ name: "ช็อก" })
    expect(byName.meta.total).toBe(1)
    expect(byName.data[0]).toMatchObject({
      name: "ช็อกโกแลต",
      parent: { name: "เค้ก" },
      isFirst: false,
      isLast: true,
    })

    await setStatus(chocolate, "INACTIVE")
    await setStatus(bakery, "INACTIVE")
    expect(await names({ status: "INACTIVE" })).toEqual(["ช็อกโกแลต", "เบเกอรี"])
    expect(await names({ status: "ACTIVE" })).toEqual(["เค้ก", "ผลไม้", "คุกกี้", "ของขวัญ"])
  })

  it("จำนวนสินค้าของหมวดหลักรวมหมวดย่อย ไม่นับสินค้าที่ลบแล้ว", async () => {
    const { cake, fruit, chocolate } = await seed()
    await addProduct(cake)
    await addProduct(fruit)
    await addProduct(fruit)
    await addProduct(chocolate, new Date())

    // แยกหน้ากัน เพื่อให้หมวดหลักนับหมวดย่อยที่อยู่คนละหน้าด้วย
    const count = async (page: number) => (await list({ page, limit: 1 })).data[0].productCount
    expect(await Promise.all([1, 2, 3, 4].map(count))).toEqual([3, 2, 0, 0])
  })
})

describe("PATCH /product-categories/:id/move", () => {
  it("สลับกับหมวดข้างเคียงระดับเดียวกัน หมวดย่อยตามไปด้วย", async () => {
    const { cake, fruit } = await seed()

    const res = await move(cake, "DOWN").expect(200)
    expect(res.body.data).toMatchObject({ id: cake, name: "เค้ก", parent: null, childCount: 2 })
    expect(await names()).toEqual(["เบเกอรี", "คุกกี้", "เค้ก", "ผลไม้", "ช็อกโกแลต", "ของขวัญ"])

    await move(fruit, "DOWN").expect(200)
    await move(cake, "UP").expect(200)
    expect(await names()).toEqual(["เค้ก", "ช็อกโกแลต", "ผลไม้", "เบเกอรี", "คุกกี้", "ของขวัญ"])
  })

  it("อยู่สุดขอบตอบ 200 โดยไม่เปลี่ยนอะไร", async () => {
    const { cake, chocolate, gift } = await seed()
    const before = await prisma.productCategory.findMany({ orderBy: { id: "asc" } })

    await move(cake, "UP").expect(200)
    await move(gift, "DOWN").expect(200)
    await move(chocolate, "DOWN").expect(200)

    expect(await prisma.productCategory.findMany({ orderBy: { id: "asc" } })).toEqual(before)
  })

  it("ลำดับซ้ำกันหมด ย้ายครั้งเดียวเลื่อนหนึ่งขั้นพอดี และได้ลำดับที่ไม่ซ้ำ", async () => {
    // เวลาสร้างเท่ากันด้วย จึงเหลือแค่ id ที่ตัดสินลำดับ
    const createdAt = new Date()
    const letters = ["a", "b", "c", "d"]
    const rows = letters.map((name) => ({ id: randomUUID(), name, createdAt }))
    await prisma.productCategory.createMany({ data: rows })
    const start = [...rows].sort((a, b) => (a.id < b.id ? -1 : 1)).map(({ name }) => name)
    const idOf = (name: string) => rows.find((row) => row.name === name)!.id
    expect(await names()).toEqual(start)
    expect(await labels()).toEqual(start)

    const [first, second, third, fourth] = start
    await move(idOf(third), "UP").expect(200)
    expect(await names()).toEqual([first, third, second, fourth])

    const saved = await prisma.productCategory.findMany({ orderBy: { sortOrder: "asc" } })
    expect(saved.map(({ sortOrder }) => sortOrder)).toEqual([1, 2, 3, 4])

    await move(idOf(first), "DOWN").expect(200)
    expect(await names()).toEqual([third, first, second, fourth])
  })

  it("หมวดที่สร้างใหม่ต่อท้ายได้แม้ของเดิมลำดับซ้ำกัน", async () => {
    await prisma.productCategory.createMany({ data: [{ name: "a" }, { name: "b" }] })
    await add("ใหม่")
    expect((await names()).at(-1)).toBe("ใหม่")
  })

  it("ไม่เปลี่ยนวันที่แก้ไขของหมวดใดเลย", async () => {
    const { cake, bakery } = await seed()
    const before = await Promise.all([cake, bakery].map(stored))
    await move(cake, "DOWN").expect(200)
    const after = await Promise.all([cake, bakery].map(stored))
    expect(after.map((row) => row.updatedAt)).toEqual(before.map((row) => row.updatedAt))
  })

  it("ค่าผิดตอบ 400 ไม่พบหมวดตอบ 404 และ id ตัวพิมพ์ใหญ่ใช้ได้", async () => {
    const { cake, bakery } = await seed()
    await move(cake, "LEFT").expect(400)
    await agent.patch(`${PATH}/${cake}/move`).send({}).expect(400)
    await agent.patch(`${PATH}/abc/move`).send({ direction: "UP" }).expect(400)
    await move(randomUUID(), "UP").expect(404)

    await move(bakery.toUpperCase(), "DOWN").expect(200)
    expect(await names()).toEqual(["เค้ก", "ผลไม้", "ช็อกโกแลต", "ของขวัญ", "เบเกอรี", "คุกกี้"])
  })
})

describe("GET /product-categories/options", () => {
  it("ลำดับตรงกับตาราง และหมวดย่อยแสดงหมวดหลักนำหน้า", async () => {
    const { bakery } = await seed()
    await move(bakery, "UP").expect(200)

    const rows = (await list()).data
    expect(await options()).toEqual(
      rows.map(({ id, name, parent }) => ({
        value: id,
        label: parent ? `${parent.name} › ${name}` : name,
        status: "ACTIVE",
      })),
    )
  })

  it("ค้นได้ทั้งชื่อตัวเองและหมวดหลัก", async () => {
    await seed()
    expect(await labels("ผลไม้")).toEqual(["เค้ก › ผลไม้"])
    expect(await labels("เค้ก")).toEqual(["เค้ก", "เค้ก › ผลไม้", "เค้ก › ช็อกโกแลต"])
    expect(await labels("ไม่มี")).toEqual([])
  })

  it("ปิดหมวดหลักแล้วซ่อนหมวดย่อย เปิดกลับแล้วเหมือนเดิม", async () => {
    const { cake, chocolate } = await seed()
    await setStatus(chocolate, "INACTIVE")
    const before = await labels()

    await setStatus(cake, "INACTIVE")
    expect(await labels()).toEqual(["เบเกอรี", "เบเกอรี › คุกกี้", "ของขวัญ"])
    expect(await names({ status: "INACTIVE" })).toEqual(["เค้ก", "ช็อกโกแลต"])

    await setStatus(cake, "ACTIVE")
    expect(await labels()).toEqual(before)
  })

  it("ขอรวมหมวดที่ปิดได้ หมวดย่อยของหมวดหลักที่ปิดนับว่าปิดด้วย เพราะเลือกให้สินค้าไม่ได้เหมือนกัน", async () => {
    const { bakery, chocolate } = await seed()
    await setStatus(chocolate, "INACTIVE")
    await setStatus(bakery, "INACTIVE")
    const get = async (query: object) => {
      const res = await agent.get(`${PATH}/options`).query(query).expect(200)
      return res.body.data.map((item: { label: string; status: string }) => [
        item.label,
        item.status,
      ])
    }

    expect(await get({ includeInactive: true })).toEqual([
      ["เค้ก", "ACTIVE"],
      ["เค้ก › ผลไม้", "ACTIVE"],
      ["เค้ก › ช็อกโกแลต", "INACTIVE"],
      ["เบเกอรี", "INACTIVE"],
      ["เบเกอรี › คุกกี้", "INACTIVE"],
      ["ของขวัญ", "ACTIVE"],
    ])
    expect(await get({ includeInactive: true, search: "คุกกี้" })).toEqual([
      ["เบเกอรี › คุกกี้", "INACTIVE"],
    ])

    const active = [
      ["เค้ก", "ACTIVE"],
      ["เค้ก › ผลไม้", "ACTIVE"],
      ["ของขวัญ", "ACTIVE"],
    ]
    expect(await get({})).toEqual(active)
    expect(await get({ includeInactive: false })).toEqual(active)
    await agent.get(`${PATH}/options`).query({ includeInactive: "x" }).expect(400)
  })
})

it("GET /product-categories/parent-options มีเฉพาะหมวดหลัก รวมที่ปิดอยู่", async () => {
  const { cake, bakery, gift } = await seed()
  await setStatus(bakery, "INACTIVE")

  expect(await options(undefined, "parent-options")).toEqual([
    { value: cake, label: "เค้ก", status: "ACTIVE" },
    { value: bakery, label: "เบเกอรี", status: "INACTIVE" },
    { value: gift, label: "ของขวัญ", status: "ACTIVE" },
  ])
  expect(await options("ขวัญ", "parent-options")).toHaveLength(1)
})

it("สร้างสินค้าในหมวดย่อยที่หมวดหลักปิดอยู่ไม่ได้ เปิดกลับแล้วสร้างได้", async () => {
  const { cake, fruit } = await seed()
  const create = () => agent.post("/api/v1/products").send(productBody(fruit))

  await setStatus(cake, "INACTIVE")
  const res = await create().expect(400)
  expect(res.body.message).toBe("หมวดหลักของหมวดหมู่นี้ถูกปิดใช้งาน")

  await setStatus(cake, "ACTIVE")
  await create().expect(201)
})

describe("DELETE /product-categories/:id", () => {
  it("มีหมวดย่อยตอบ 409 แม้มีสินค้าด้วย ลบหมวดย่อยแล้วจึงลบได้", async () => {
    const { bakery, cookie } = await seed()
    const product = await addProduct(bakery)

    const res = await agent.delete(`${PATH}/${bakery}`).expect(409)
    expect(res.body.message).toBe("ต้องย้ายหรือลบหมวดย่อยก่อน")

    await agent.delete(`${PATH}/${cookie}`).expect(204)
    await prisma.product.delete({ where: { id: product.id } })
    await agent.delete(`${PATH}/${bakery}`).expect(204)
  })
})

describe("คำขอพร้อมกัน", { timeout: ROUNDS_TIMEOUT }, () => {
  /** วนหลายรอบ เพราะรอบเดียวอาจบังเอิญทำงานต่อกันพอดี */
  const repeat = async (run: (round: number) => Promise<void>) => {
    for (let round = 0; round < ROUNDS; round++) await run(round)
  }
  const statuses = async (requests: PromiseLike<{ status: number }>[]) =>
    (await Promise.all(requests)).map(({ status }) => status).sort()
  const expectDistinctPositions = async () => {
    const groups = await prisma.productCategory.groupBy({
      by: ["parentId", "sortOrder"],
      _count: true,
    })
    expect(groups.filter(({ _count }) => _count > 1)).toEqual([])
  }

  it("สองหมวดย้ายไปอยู่ใต้กัน สำเร็จแค่คำขอเดียว", async () => {
    await repeat(async (round) => {
      const [a, b] = [await add(`a${round}`), await add(`b${round}`)]
      expect(await statuses([sendPut(a, { parentId: b }), sendPut(b, { parentId: a })])).toEqual([
        200, 409,
      ])
    })
    expect(await countThirdLevel()).toBe(0)
  })

  it("ย้ายหมวดไปเป็นหมวดย่อย ขณะที่มีคนเพิ่มหมวดย่อยให้มัน", async () => {
    const main = await add("หลัก")
    await repeat(async (round) => {
      const id = await add(`a${round}`)
      const result = await statuses([sendPut(id, { parentId: main }), post(`ย่อย ${round}`, id)])
      expect(result).toEqual([expect.toBeOneOf([200, 201]), 409])
    })
    expect(await countThirdLevel()).toBe(0)
  })

  it("ลบหมวดหลักขณะที่มีคนเพิ่มหมวดย่อย ไม่ตอบ 500", async () => {
    await repeat(async (round) => {
      const id = await add(`a${round}`)
      const [removed, created] = await Promise.all([
        agent.delete(`${PATH}/${id}`),
        post(`ย่อย ${round}`, id),
      ])
      expect([
        [204, 400],
        [409, 201],
      ]).toContainEqual([removed.status, created.status])
    })
  })

  it("สร้างสินค้าในหมวดที่กำลังย้าย เปลี่ยนหมวดหลัก หรือลบ ไม่ล็อกค้างและลำดับไม่ซ้ำ", async () => {
    const [m1, m2] = [await add("m1"), await add("m2")]
    await add("ย่อยเดิม", m1)
    const createProduct = (categoryId: string) => {
      const code = randomUUID()
      return agent.post("/api/v1/products").send(
        productBody(categoryId, {
          slug: code,
          skus: [{ sku: code, price: "350.00", initialStock: 1 }],
          images: [{ path: imagePath(), sortOrder: 0 }],
        }),
      )
    }

    await repeat(async (round) => {
      const sub = await add(`s${round}`, m1)
      // สลับรอบที่ไม่ลบ เพื่อให้รู้ว่าการย้ายอย่างเดียวไม่ทำให้สร้างสินค้าไม่สำเร็จ
      const isDeleting = round % 2 === 1
      const [products, categories, removed] = await Promise.all([
        statuses([createProduct(sub), createProduct(sub), createProduct(sub)]),
        statuses([move(sub, "UP"), move(m1, "DOWN"), sendPut(sub, { parentId: m2 })]),
        isDeleting ? statuses([agent.delete(`${PATH}/${sub}`)]) : [],
      ])

      for (const status of categories) expect(status).toBeOneOf(isDeleting ? [200, 404] : [200])
      for (const status of removed) expect(status).toBeOneOf([204, 409])
      // 500 ยอมรับเฉพาะเมื่อหมวดถูกลบไประหว่างสร้าง ดู docs/known-issues.md
      const allowed = removed[0] === 204 ? [201, 400, 500] : [201]
      for (const status of products) expect(status).toBeOneOf(allowed)
      await expectDistinctPositions()
    })
    expect(await countThirdLevel()).toBe(0)
  })

  it("สร้าง ย้ายลำดับ เปลี่ยนหมวดหลัก และลบพร้อมกัน ลำดับไม่ซ้ำและไม่มีใครค้าง", async () => {
    const mains = [await add("m1"), await add("m2"), await add("m3"), await add("m4")]
    const [m1, m2, m3, m4] = mains

    await repeat(async (round) => {
      const sub = await add(`s${round}`, m1)
      const result = await statuses([
        move(m1, "DOWN"),
        move(m2, "UP"),
        move(m3, "UP"),
        sendPut(sub, { parentId: m2 }),
        sendPut(m4, { name: "m4", parentId: round % 2 ? null : m3 }),
        post(`n${round}`),
        post(`o${round}`),
        agent.delete(`${PATH}/${sub}`),
      ])
      for (const status of result) expect(status).toBeOneOf([200, 201, 204, 404])
      await expectDistinctPositions()
    })
    expect(await countThirdLevel()).toBe(0)
  })
})
