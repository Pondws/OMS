import { randomUUID } from "node:crypto"
import { IRouter } from "express"
import request from "supertest"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import app from "../src/app"
import { authenticate } from "../src/middlewares/auth.middleware"
import { featureRouters, routes } from "../src/routes"
import { login, prisma, resetShop } from "./helpers/db"

const ROLES = ["ADMIN", "MANAGER", "STAFF", "KITCHEN"] as const

// เขียนแยกจากตารางในโค้ด เพื่อให้เทสต์ไม่ผ่านเมื่อมีใครแก้ตารางโดยไม่ตั้งใจ
const PERMISSIONS = {
  ADMIN: {
    product: "manage",
    inventory: "manage",
    staff: "manage",
    customer: "manage",
    order: "manage",
    payment: "manage",
    production: "manage",
    report: "manage",
  },
  MANAGER: {
    product: "manage",
    inventory: "manage",
    staff: "view",
    customer: "manage",
    order: "manage",
    payment: "manage",
    production: "manage",
    report: "manage",
  },
  STAFF: {
    product: "view",
    inventory: "view",
    staff: "none",
    customer: "edit",
    order: "edit",
    payment: "edit",
    production: "view",
    report: "none",
  },
  KITCHEN: {
    product: "view",
    inventory: "edit",
    staff: "none",
    customer: "none",
    order: "none",
    payment: "none",
    production: "edit",
    report: "none",
  },
} as const

const FEATURE_OF_PATH = {
  "/upload-image": "product",
  "/product-categories": "product",
  "/product-tags": "product",
  "/product-sets": "product",
  "/variant-attributes": "product",
  "/products": "product",
  "/inventory": "inventory",
  "/staff": "staff",
  "/payments": "payment",
  "/order-files": "order",
  "/orders": "order",
  "/production": "production",
  "/reports": "report",
  "/customers": "customer",
  "/customers/:id/addresses": "customer",
} as const

const METHODS_OF_LEVEL = {
  none: [],
  view: ["get"],
  edit: ["get", "post", "put", "patch"],
  manage: ["get", "post", "put", "patch", "delete"],
} as const

// ลบที่อยู่คือการแก้ข้อมูลลูกค้า ไม่ใช่การลบลูกค้า
const DELETE_AT_EDIT_LEVEL = ["/customers/:id/addresses"]

// คืนเงินและยกเลิกรายการเงินต้องระดับจัดการ แม้เป็น POST
const POST_AT_MANAGE_LEVEL = ["POST /payments/refunds", "POST /payments/:id/void"]

// บอกยอดเงินค้างก่อนลบลูกค้า จึงให้เฉพาะคนที่ลบได้ แม้เป็น GET
const GET_AT_MANAGE_LEVEL = ["GET /customers/:id/open-money"]
const AT_MANAGE_LEVEL = [...POST_AT_MANAGE_LEVEL, ...GET_AT_MANAGE_LEVEL]

type Method = (typeof METHODS_OF_LEVEL)["manage"][number]

const registeredRoutes = featureRouters.flatMap(({ path, router }) =>
  router.stack.flatMap(({ route }) => {
    if (!route) throw new Error(`${path} มี middleware หรือ router ซ้อน ที่เทสต์นี้ไล่ไม่ถึง`)
    const methods = [...new Set(route.stack.map(({ method }) => method as Method))]
    return methods.map((method) => ({
      method,
      base: path as keyof typeof FEATURE_OF_PATH,
      url: `/api/v1${path}${route.path}`.replace(/:\w+/g, () => randomUUID()),
      name: `${method.toUpperCase()} ${path}${route.path}`,
    }))
  }),
)

type Session = Awaited<ReturnType<typeof login>>
let sessions: Record<(typeof ROLES)[number], Session>

beforeAll(async () => {
  await resetShop()
  const entries = []
  for (const role of ROLES) entries.push([role, await login(role)])
  sessions = Object.fromEntries(entries)
})

describe("route ที่ลงทะเบียนไว้", () => {
  const routersIn = (router: Pick<IRouter, "stack">) =>
    router.stack.filter(({ handle }) => "stack" in handle).map(({ handle }) => handle)
  const pathsIn = (router: Pick<IRouter, "stack">) =>
    router.stack.flatMap(({ route }) => route?.path ?? [])

  it("ทุก route ผูก feature ยกเว้น /me", () => {
    expect(routes.stack[0].handle).toBe(authenticate)
    expect(pathsIn(routes)).toEqual(["/me"])
    expect(routersIn(routes)).toEqual(featureRouters.map(({ router }) => router))
    // authenticate กับ /me แล้วตามด้วยตัวตรวจสิทธิ์และ router ของแต่ละ path
    // นับทั้งหมด เพราะ handler ที่ผูกด้วย routes.use ตรง ๆ ไม่ใช่ทั้ง route และ router
    expect(routes.stack).toHaveLength(2 + featureRouters.length * 2)
  })

  it("ไม่มี route ของ API นอก /api/v1 นอกจากของ Better Auth", () => {
    expect(pathsIn(app.router)).toEqual(["/api/auth/{*any}"])
    expect(routersIn(app.router)).toEqual([routes])
  })

  it("ผูก feature ถูกตัว", () => {
    expect(
      Object.fromEntries(featureRouters.map(({ path, feature }) => [path, feature])),
    ).toMatchObject(FEATURE_OF_PATH)
  })
})

describe.each(ROLES)("%s", (role) => {
  it.each(registeredRoutes)("$name", async ({ method, base, url, name }) => {
    const level = PERMISSIONS[role][FEATURE_OF_PATH[base]]
    const allowed =
      ((METHODS_OF_LEVEL[level] as readonly Method[]).includes(method) &&
        (level === "manage" || !AT_MANAGE_LEVEL.includes(name))) ||
      (method === "delete" && level === "edit" && DELETE_AT_EDIT_LEVEL.includes(base))

    const res = await sessions[role].agent[method](url)

    if (allowed) {
      // id สุ่มและไม่มี body จึงได้ 200, 400 หรือ 404 แล้วแต่ route
      expect([200, 400, 404]).toContain(res.status)
    } else {
      expect(res.status).toBe(403)
      expect(res.body).toEqual({ message: "คุณไม่มีสิทธิ์ทำรายการนี้" })
    }
  })

  it("GET /me ส่งข้อมูลตัวเองและสิทธิ์ครบทุก feature", async () => {
    const { agent, userId, email } = sessions[role]
    const res = await agent.get("/api/v1/me").expect(200)
    expect(res.body).toEqual({
      data: { id: userId, name: "ผู้ทดสอบ", email, role, permissions: PERMISSIONS[role] },
    })
  })
})

describe("method อื่น", () => {
  it("HEAD ใช้ระดับเดียวกับ GET", async () => {
    await sessions.STAFF.agent.head("/api/v1/product-tags").expect(200)
  })

  it("method ที่ไม่รู้จักต้องใช้ระดับจัดการ", async () => {
    await sessions.KITCHEN.agent.purge("/api/v1/inventory").expect(403)
    await sessions.MANAGER.agent.purge("/api/v1/inventory").expect(404)
  })
})

it("GET /me ไม่ได้ล็อกอินตอบ 401", async () => {
  await request(app).get("/api/v1/me").expect(401)
})

it("เปลี่ยน role แล้ว request ถัดไปใช้สิทธิ์ใหม่", async () => {
  const { agent, userId } = await login("STAFF")
  const url = `/api/v1/product-categories/${randomUUID()}`
  await agent.delete(url).expect(403)

  await prisma.user.update({ where: { id: userId }, data: { role: "MANAGER" } })
  await agent.delete(url).expect(404)

  await prisma.user.update({ where: { id: userId }, data: { role: "STAFF" } })
  await agent.delete(url).expect(403)
})

describe("แก้ role หรือสถานะของตัวเองผ่าน /api/auth", () => {
  let staff: Session
  beforeEach(async () => {
    staff = await login("STAFF")
  })

  const account = (id: string) =>
    prisma.user.findUniqueOrThrow({ where: { id }, select: { role: true, status: true } })

  it.each([{ role: "ADMIN" }, { status: "INACTIVE" }])("update-user %o ไม่ได้", async (fields) => {
    const res = await staff.agent.post("/api/auth/update-user").send({ name: "ชื่อใหม่", ...fields })

    expect(res.status).toBe(400)
    expect(await account(staff.userId)).toEqual({ role: "STAFF", status: "ACTIVE" })
  })

  it("update-session เปลี่ยนเจ้าของ session หรือ role ไม่ได้", async () => {
    await staff.agent
      .post("/api/auth/update-session")
      .send({ userId: sessions.ADMIN.userId, role: "ADMIN", user: { role: "ADMIN" } })

    const { body } = await staff.agent.get("/api/v1/me").expect(200)
    expect(body.data).toMatchObject({ id: staff.userId, role: "STAFF" })
  })

  it("สมัครเองเป็นแอดมินไม่ได้", async () => {
    const email = `${randomUUID()}@example.com`
    const res = await request(app)
      .post("/api/auth/sign-up/email")
      .send({ email, name: "ใครก็ได้", password: randomUUID(), role: "ADMIN" })

    expect(res.status).toBe(400)
    expect(await prisma.user.count({ where: { email } })).toBe(0)
  })
})

describe("บัญชีที่ปิดแล้ว", () => {
  const setStatus = (id: string, status: "ACTIVE" | "INACTIVE") =>
    prisma.user.update({ where: { id }, data: { status } })
  const signIn = (email: string, password: string) =>
    request(app).post("/api/auth/sign-in/email").send({ email, password })

  it("รหัสผ่านถูกตอบ 403 พร้อมเหตุผล และไม่สร้าง session", async () => {
    const { userId, email, password } = await login()
    await prisma.session.deleteMany({ where: { userId } })
    await setStatus(userId, "INACTIVE")

    const res = await signIn(email, password)

    expect(res.status).toBe(403)
    expect(res.body).toEqual({
      code: "ACCOUNT_DISABLED",
      message: "บัญชีนี้ถูกปิดใช้งาน กรุณาติดต่อแอดมิน",
    })
    expect(res.headers["set-cookie"]).toBeUndefined()
    expect(await prisma.session.count({ where: { userId } })).toBe(0)
  })

  it("รหัสผ่านผิดตอบเหมือนอีเมลที่ไม่มีในระบบ", async () => {
    const { userId, email } = await login()
    await setStatus(userId, "INACTIVE")

    const wrongPassword = await signIn(email, "wrong-password")
    const unknownEmail = await signIn(`${randomUUID()}@example.com`, "wrong-password")

    expect(wrongPassword.status).toBe(401)
    expect(wrongPassword.body).toEqual(unknownEmail.body)
  })

  it("session ที่ยังเหลืออยู่ได้ 401 แม้เป็นแอดมิน", async () => {
    const { agent, userId } = await login()
    await setStatus(userId, "INACTIVE")

    const res = await agent.get("/api/v1/product-tags")

    expect(res.status).toBe(401)
    expect(res.body).toEqual({ message: "Unauthorized" })
    await agent.get("/api/v1/me").expect(401)
  })

  // หน้า /login ส่งคนที่ get-session บอกว่ายังล็อกอินอยู่กลับเข้าระบบ จึงจะวนไม่จบถ้าสองที่นี้ตอบไม่ตรงกัน
  it("get-session ไม่บอกว่ายังล็อกอินอยู่", async () => {
    const { agent, userId } = await login()
    await setStatus(userId, "INACTIVE")

    const { body } = await agent.get("/api/auth/get-session").expect(200)

    expect(body).toBeNull()
  })

  it("แก้ข้อมูลหรือเปลี่ยนรหัสผ่านของตัวเองไม่ได้", async () => {
    const { agent, userId, password } = await login()
    await setStatus(userId, "INACTIVE")

    await agent.post("/api/auth/update-user").send({ name: "ชื่อใหม่" }).expect(401)
    await agent
      .post("/api/auth/change-password")
      .send({ currentPassword: password, newPassword: randomUUID(), revokeOtherSessions: true })
      .expect(401)
  })

  it("เปิดบัญชีแล้วล็อกอินได้อีก", async () => {
    const { userId, email, password } = await login()
    await setStatus(userId, "INACTIVE")
    await setStatus(userId, "ACTIVE")
    await signIn(email, password).expect(200)
  })
})

describe("ต่ออายุ session", () => {
  const DAY = 24 * 60 * 60 * 1000

  it("session ที่ถึงเวลาต่ออายุส่ง cookie ใหม่ และ cookie นั้นใช้ได้", async () => {
    const { agent, userId } = await login("STAFF")
    await prisma.session.updateMany({
      where: { userId },
      data: { expiresAt: new Date(Date.now() + 2 * DAY) },
    })

    const res = await agent.get("/api/v1/me").expect(200)

    const cookies = res.get("Set-Cookie") ?? []
    const renewed = cookies.find((cookie) => cookie.includes("session_token="))
    expect(renewed).toMatch(/Max-Age=604800/i)
    const { expiresAt } = await prisma.session.findFirstOrThrow({ where: { userId } })
    expect(expiresAt.getTime()).toBeGreaterThan(Date.now() + 6 * DAY)

    await request(app).get("/api/v1/me").set("Cookie", renewed!.split(";")[0]).expect(200)
  })

  it("session ที่ยังใหม่ไม่ส่ง cookie ซ้ำ", async () => {
    const { agent } = await login("STAFF")
    const res = await agent.get("/api/v1/me").expect(200)
    expect(res.get("Set-Cookie")).toBeUndefined()
  })
})
