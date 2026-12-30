import { randomUUID } from "node:crypto"
import request from "supertest"
import { beforeEach, describe, expect, it } from "vitest"

import { UserRole } from "../generated/prisma/client"
import { setUserRole } from "../scripts/user-account"
import app from "../src/app"
import { ROLE_PERMISSIONS } from "../src/permissions"
import { login, prisma, waitUntilBlocked } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
let admin: Session

beforeEach(async () => {
  await prisma.user.deleteMany()
  admin = await login("ADMIN")
})

const createUser = (data: { name: string; email?: string; role?: UserRole; createdAt?: Date }) =>
  prisma.user.create({ data: { email: `${randomUUID()}@example.com`, ...data } })
const accountOf = (id: string) =>
  prisma.user.findUniqueOrThrow({ where: { id }, select: { role: true, status: true } })
const setRole = (by: Session, id: string, role: string) =>
  by.agent.patch(`/api/v1/staff/${id}/role`).send({ role })
const setStatus = (by: Session, id: string, status: string) =>
  by.agent.patch(`/api/v1/staff/${id}/status`).send({ status })
const list = async (query: Record<string, unknown> = {}, by = admin) =>
  (await by.agent.get("/api/v1/staff").query(query).expect(200)).body

describe("GET /staff", () => {
  it("ส่งเฉพาะข้อมูลที่หน้าเว็บใช้ ไม่มีรหัสผ่านหรือ token", async () => {
    const other = await login("MANAGER")

    const { data, meta } = await list()

    expect(meta).toEqual({ page: 1, limit: 20, total: 1, totalPages: 1 })
    expect(data).toEqual([
      {
        id: other.userId,
        name: "ผู้ทดสอบ",
        email: other.email,
        role: "MANAGER",
        status: "ACTIVE",
        createdAt: expect.any(String),
        isLastActiveAdmin: false,
      },
    ])
  })

  it("ไม่แสดงบัญชีของคนที่ดูอยู่ แม้ค้นหาตรงตัว และไม่นับในจำนวนรวม", async () => {
    const other = await login("ADMIN")

    for (const query of [{}, { role: "ADMIN" }, { search: "ผู้ทดสอบ" }]) {
      const { data, meta } = await list(query)
      expect(data.map(({ id }: { id: string }) => id)).toEqual([other.userId])
      expect(meta.total).toBe(1)
    }
    expect((await list({ search: admin.email })).data).toEqual([])
  })

  it("ส่งตารางสิทธิ์ของทุก role ให้กล่องเปลี่ยน role ใช้", async () => {
    expect((await list()).rolePermissions).toEqual(ROLE_PERMISSIONS)
  })

  it("เรียงคนที่สร้างล่าสุดก่อน และแบ่งหน้า", async () => {
    await createUser({ name: "เก่า", createdAt: new Date("2020-01-01") })
    await createUser({ name: "เก่ากว่า", createdAt: new Date("2019-01-01") })
    await createUser({ name: "ใหม่" })

    const { data, meta } = await list({ page: 2, limit: 2 })

    expect(data.map(({ name }: { name: string }) => name)).toEqual(["เก่ากว่า"])
    expect(meta).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 })
  })

  it("เรียงตามคอลัมน์ ค่าที่เท่ากันคงลำดับเริ่มต้น และยังไม่มีบัญชีของคนที่ดู", async () => {
    await createUser({ name: "เกด", role: "KITCHEN", createdAt: new Date("2020-01-03") })
    await createUser({ name: "ขวัญ", role: "MANAGER", createdAt: new Date("2020-01-02") })
    await createUser({ name: "กานดา", role: "KITCHEN", createdAt: new Date("2020-01-01") })
    const names = async (sortBy: string, sortDir = "asc") =>
      (await list({ sortBy, sortDir })).data.map(({ name }: { name: string }) => name)

    expect(await names("name")).toEqual(["กานดา", "เกด", "ขวัญ"])
    expect(await names("name", "desc")).toEqual(["ขวัญ", "เกด", "กานดา"])
    expect(await names("role")).toEqual(["ขวัญ", "เกด", "กานดา"])
    expect(await names("role", "desc")).toEqual(["เกด", "กานดา", "ขวัญ"])
    expect(await names("status")).toEqual(["เกด", "ขวัญ", "กานดา"])
    expect(await names("createdAt")).toEqual(["กานดา", "ขวัญ", "เกด"])
  })

  it.each([
    ["ชื่อ", { search: "กนก" }],
    ["อีเมลโดยไม่สนตัวพิมพ์", { search: "KANOK_K@" }],
    ["role", { role: "KITCHEN" }],
    ["สถานะ", { status: "INACTIVE" }],
    ["ทุกตัวกรองพร้อมกัน", { search: "kanok", role: "KITCHEN", status: "INACTIVE" }],
  ])("กรองด้วย%s", async (_label, query) => {
    const kanok = await createUser({ name: "กนก", email: "kanok_k@example.com", role: "KITCHEN" })
    await prisma.user.update({ where: { id: kanok.id }, data: { status: "INACTIVE" } })
    await createUser({ name: "มานี", email: "kanokXk@example.org" })

    const { data, meta } = await list(query)

    expect(data.map(({ id }: { id: string }) => id)).toEqual([kanok.id])
    expect(meta.total).toBe(1)
  })

  it.each([
    { sortBy: "email" },
    { role: "OWNER" },
    { status: "PENDING" },
    { search: "a".repeat(201) },
  ])("ตัวกรองผิด %o ตอบ 400", async (query) => {
    await admin.agent.get("/api/v1/staff").query(query).expect(400)
  })

  it("บอกแอดมินคนสุดท้ายโดยไม่นับคนที่ปิดบัญชี และไม่ขึ้นกับตัวกรอง", async () => {
    const other = await login("ADMIN")
    const manager = await login("MANAGER")
    const lastAdmins = async () =>
      (await list({ role: "ADMIN" }, manager)).data
        .filter((row: { isLastActiveAdmin: boolean }) => row.isLastActiveAdmin)
        .map(({ id }: { id: string }) => id)

    expect(await lastAdmins()).toEqual([])
    await setStatus(admin, other.userId, "INACTIVE").expect(200)
    expect(await lastAdmins()).toEqual([admin.userId])
  })

  it("นับตัวเองเป็นแอดมินด้วย แอดมินอีกคนจึงไม่ใช่คนสุดท้าย", async () => {
    const other = await login("ADMIN")
    expect((await list()).data).toMatchObject([{ id: other.userId, isLastActiveAdmin: false }])
  })
})

describe("PATCH /staff/:id/role", () => {
  it("เปลี่ยน role แล้ว request ถัดไปของคนนั้นใช้สิทธิ์ใหม่", async () => {
    const staff = await login("STAFF")
    await staff.agent.get("/api/v1/staff").expect(403)

    const { body } = await setRole(admin, staff.userId, "MANAGER").expect(200)

    expect(body).toEqual({
      data: {
        id: staff.userId,
        name: "ผู้ทดสอบ",
        email: staff.email,
        role: "MANAGER",
        status: "ACTIVE",
        createdAt: expect.any(String),
      },
    })
    await staff.agent.get("/api/v1/staff").expect(200)
  })

  it("ลดสิทธิ์แอดมินคนอื่นได้เมื่อยังเหลือแอดมิน", async () => {
    const other = await login("ADMIN")
    await setRole(admin, other.userId, "STAFF").expect(200)
    expect(await accountOf(other.userId)).toEqual({ role: "STAFF", status: "ACTIVE" })
  })

  it("เปลี่ยนของตัวเองไม่ได้ แม้มีแอดมินคนอื่น", async () => {
    await login("ADMIN")
    const res = await setRole(admin, admin.userId, "STAFF").expect(409)
    expect(res.body.message).toContain("ของตัวเอง")
    expect((await accountOf(admin.userId)).role).toBe("ADMIN")
  })

  it.each([{}, { role: "OWNER" }, { role: "STAFF", status: "INACTIVE" }])(
    "body ผิด %o ตอบ 400",
    async (body) => {
      const { id } = await createUser({ name: "กนก" })
      await admin.agent.patch(`/api/v1/staff/${id}/role`).send(body).expect(400)
    },
  )

  it("ไม่พบบัญชีตอบ 404", async () => {
    await setRole(admin, randomUUID(), "STAFF").expect(404)
  })
})

describe("PATCH /staff/:id/status", () => {
  it("ปิดบัญชีแล้วลบทุก session ของคนนั้นคนเดียว และล็อกอินใหม่ไม่ได้", async () => {
    const staff = await login("STAFF")
    const signIn = () =>
      request(app)
        .post("/api/auth/sign-in/email")
        .send({ email: staff.email, password: staff.password })
    await signIn().expect(200)
    expect(await prisma.session.count({ where: { userId: staff.userId } })).toBe(2)

    const { body } = await setStatus(admin, staff.userId, "INACTIVE").expect(200)

    expect(body.data).toMatchObject({ id: staff.userId, status: "INACTIVE" })
    expect(await prisma.session.count({ where: { userId: staff.userId } })).toBe(0)
    await staff.agent.get("/api/v1/me").expect(401)
    await signIn().expect(403)
    await admin.agent.get("/api/v1/me").expect(200)
  })

  it("เปิดอีกครั้งแล้วล็อกอินได้ โดย role เดิมยังอยู่", async () => {
    const staff = await login("KITCHEN")
    await setStatus(admin, staff.userId, "INACTIVE").expect(200)
    await setStatus(admin, staff.userId, "ACTIVE").expect(200)

    await staff.agent.get("/api/v1/me").expect(401)
    await staff.agent
      .post("/api/auth/sign-in/email")
      .send({ email: staff.email, password: staff.password })
      .expect(200)
    expect(await accountOf(staff.userId)).toEqual({ role: "KITCHEN", status: "ACTIVE" })
  })

  it("เปิดอีกครั้งแล้ว session ที่สร้างสวนกับตอนปิดบัญชีใช้ไม่ได้", async () => {
    const staff = await login("STAFF")
    const session = await prisma.session.findFirstOrThrow({ where: { userId: staff.userId } })
    await setStatus(admin, staff.userId, "INACTIVE").expect(200)
    // การล็อกอินที่ตรวจสถานะก่อนปิดบัญชี แต่บันทึก session หลังปิด
    await prisma.session.create({ data: session })

    await setStatus(admin, staff.userId, "ACTIVE").expect(200)

    await staff.agent.get("/api/v1/me").expect(401)
    expect(await prisma.session.count({ where: { userId: staff.userId } })).toBe(0)
  })

  it("เปิดบัญชีที่เปิดอยู่แล้วไม่ทำให้หลุดจากระบบ", async () => {
    const staff = await login("STAFF")
    await setStatus(admin, staff.userId, "ACTIVE").expect(200)
    await staff.agent.get("/api/v1/me").expect(200)
  })

  it("ปิดบัญชีของตัวเองไม่ได้ และยังล็อกอินอยู่", async () => {
    await login("ADMIN")
    const res = await setStatus(admin, admin.userId, "INACTIVE").expect(409)
    expect(res.body.message).toContain("ของตัวเอง")
    await admin.agent.get("/api/v1/me").expect(200)
  })

  it("ไม่พบบัญชีตอบ 404", async () => {
    await setStatus(admin, randomUUID(), "INACTIVE").expect(404)
  })
})

describe("ต้องเหลือแอดมินที่ใช้งานได้เสมอ", () => {
  /** ให้คำขอทั้งหมดผ่านการตรวจสิทธิ์แล้วไปรอล็อกเดียวกันก่อนปล่อย */
  const raceOnAdminLock = async <T>(requests: (() => PromiseLike<T>)[]) => {
    let sent: Promise<T>[] = []
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "user" WHERE role = 'ADMIN' ORDER BY id FOR UPDATE`
      sent = requests.map((send) => Promise.resolve(send()))
      await waitUntilBlocked(requests.length)
    })
    return Promise.all(sent)
  }
  const activeAdmins = () => prisma.user.count({ where: { role: "ADMIN", status: "ACTIVE" } })

  it.each([
    ["ลด role กันเอง", setRole, "STAFF", setRole, "STAFF"],
    ["ปิดบัญชีกันเอง", setStatus, "INACTIVE", setStatus, "INACTIVE"],
    ["คนหนึ่งลด role อีกคนปิดบัญชี", setRole, "STAFF", setStatus, "INACTIVE"],
  ])("แอดมินสองคน%sพร้อมกัน สำเร็จได้คนเดียว", async (_label, first, to, second, toSecond) => {
    const other = await login("ADMIN")

    const results = await raceOnAdminLock([
      () => first(admin, other.userId, to),
      () => second(other, admin.userId, toSecond),
    ])

    expect(results.map(({ status }) => status).sort()).toEqual([200, 403])
    expect(await activeAdmins()).toBe(1)
  })

  it("คนที่เพิ่งถูกลดสิทธิ์ระหว่างรอทำรายการต่อไม่ได้ แม้ยังเหลือแอดมินคนอื่น", async () => {
    const other = await login("ADMIN")
    await login("ADMIN")

    const results = await raceOnAdminLock([
      () => setRole(admin, other.userId, "STAFF"),
      () => setRole(other, admin.userId, "STAFF"),
    ])

    expect(results.map(({ status }) => status).sort()).toEqual([200, 403])
    expect(await activeAdmins()).toBe(2)
  })

  it("ส่ง id ของตัวเองเป็นตัวพิมพ์ใหญ่ก็ข้ามกฎไม่ได้", async () => {
    const id = admin.userId.toUpperCase()
    await setRole(admin, id, "STAFF").expect(409)
    await setStatus(admin, id, "INACTIVE").expect(409)
    expect(await activeAdmins()).toBe(1)
  })

  it("คำสั่ง user:set-role กับหน้าเว็บพร้อมกันใช้กฎเดียวกัน", async () => {
    const other = await login("ADMIN")

    const succeeded = await raceOnAdminLock<boolean>([
      () =>
        setUserRole(admin.email, "STAFF").then(
          () => true,
          () => false,
        ),
      () => setRole(admin, other.userId, "STAFF").then(({ status }) => status === 200),
    ])

    expect(succeeded.sort()).toEqual([false, true])
    expect(await activeAdmins()).toBe(1)
  })
})

it("ผู้จัดการดูได้แต่แก้ไม่ได้", async () => {
  const manager = await login("MANAGER")
  await manager.agent.get("/api/v1/staff").expect(200)
  await setRole(manager, admin.userId, "STAFF").expect(403)
  await setStatus(manager, admin.userId, "INACTIVE").expect(403)
})

it("ระดับแก้ไขยังเปลี่ยน role หรือปิดบัญชีไม่ได้ ต้องเป็นระดับจัดการ", async () => {
  const manager = await login("MANAGER")
  const { id } = await createUser({ name: "กนก" })
  const original = ROLE_PERMISSIONS.MANAGER.staff
  ROLE_PERMISSIONS.MANAGER.staff = "edit"
  try {
    await setRole(manager, id, "ADMIN").expect(403)
    await setStatus(manager, id, "INACTIVE").expect(403)
  } finally {
    ROLE_PERMISSIONS.MANAGER.staff = original
  }
  expect(await accountOf(id)).toEqual({ role: "STAFF", status: "ACTIVE" })
})
