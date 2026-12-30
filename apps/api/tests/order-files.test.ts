import { randomUUID } from "node:crypto"
import sharp from "sharp"
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from "vitest"

import { findUnusedOrderFiles, logUnusedImages } from "../src/jobs/unused-images"
import { signOrderFiles, storageBucket } from "../src/lib/image-storage"
import { orderFilePathSchema } from "../src/modules/order-files/order-files.schema"
import { login, prisma, resetShop } from "./helpers/db"

let agent: Awaited<ReturnType<typeof login>>["agent"]

type Bucket = ReturnType<typeof storageBucket>
type SignResult = Awaited<ReturnType<Bucket["createSignedUrls"]>>

// ไม่มีเทสต์ไหนเรียก Supabase จริง
const storage = Object.getPrototypeOf(storageBucket("order-files")) as Bucket
const ok = { data: {}, error: null } as never
const bucketsOf = (spy: { mock: { contexts: unknown[] } }) =>
  spy.mock.contexts.map((bucket) => (bucket as { bucketId: string }).bucketId)

const signedUrl = (path: string) => `https://storage.test/${path}?token=secret-token`
const signed = (path: string) => ({
  path,
  error: null,
  signedURL: signedUrl(path),
  signedUrl: signedUrl(path),
})
const missing = (path: string) => ({ path, error: "not found", signedURL: null, signedUrl: null })

let upload: MockInstance<Bucket["upload"]>
let remove: MockInstance<Bucket["remove"]>
let sign: MockInstance<Bucket["createSignedUrls"]>
let publicUrl: MockInstance<Bucket["getPublicUrl"]>
let logs: MockInstance[]

beforeAll(async () => {
  ;({ agent } = await login("STAFF"))
})
beforeEach(() => {
  upload = vi.spyOn(storage, "upload").mockResolvedValue(ok)
  remove = vi.spyOn(storage, "remove").mockResolvedValue(ok)
  sign = vi
    .spyOn(storage, "createSignedUrls")
    .mockImplementation(async (paths) => ({ data: paths.map(signed), error: null }))
  publicUrl = vi.spyOn(storage, "getPublicUrl")
  logs = (["log", "warn", "error"] as const).map((level) =>
    vi.spyOn(console, level).mockImplementation(() => {}),
  )
})
afterEach(() => vi.restoreAllMocks())

const orderFilePath = (folder: "slips" | "references") => `${folder}/${randomUUID()}.webp`
const small = (path: string) => path.replace(".webp", "-sm.webp")
const picture = () =>
  sharp({ create: { width: 10, height: 10, channels: 3, background: "#c08040" } })
    .jpeg()
    .toBuffer()

const send = (files: Buffer[], folder: string, as = agent) =>
  files.reduce(
    (req, file, i) =>
      req.attach("images", file, { filename: `${i}.jpg`, contentType: "image/jpeg" }),
    as.post("/api/v1/order-files").field("folder", folder),
  )

describe("POST /order-files", () => {
  it.each(["slips", "references"])(
    "เก็บใน %s ของ bucket ส่วนตัว แล้วคืน path กับลิงก์ชั่วคราว",
    async (folder) => {
      const res = await send([await picture(), await picture()], folder)

      expect(res.status).toBe(200)
      const paths = res.body.data.map(({ path }: { path: string }) => path)
      expect(paths).toHaveLength(2)
      for (const path of paths) expect(path).toMatch(new RegExp(`^${folder}/[0-9a-f-]{36}\\.webp$`))
      expect(res.body.data).toEqual(paths.map((path: string) => ({ path, url: signedUrl(path) })))

      expect(upload.mock.calls.map(([path]) => path)).toEqual(
        paths.flatMap((path: string) => [path, small(path)]),
      )
      expect(new Set([...bucketsOf(upload), ...bucketsOf(sign)])).toEqual(new Set(["order-files"]))
      expect(sign).toHaveBeenCalledExactlyOnceWith(paths, 600)
      expect(publicUrl).not.toHaveBeenCalled()
    },
  )

  it("ให้เบราว์เซอร์เก็บรูปไว้ไม่เกิน 10 นาที", async () => {
    await send([await picture()], "slips").expect(200)
    for (const [, , options] of upload.mock.calls) {
      expect(options).toEqual({ contentType: "image/webp", cacheControl: "600" })
    }
  })

  it("ครัวตอบ 403 และไม่อัปโหลด", async () => {
    const kitchen = await login("KITCHEN")
    await send([await picture()], "slips", kitchen.agent).expect(403)
    expect(upload).not.toHaveBeenCalled()
  })

  it.each(["products", "avatars", "../slips", ""])("folder %j ตอบ 400", async (folder) => {
    await send([await picture()], folder).expect(400)
    expect(upload).not.toHaveBeenCalled()
  })

  it("/upload-image ไม่รับโฟลเดอร์ของออเดอร์", async () => {
    const admin = await login()
    await admin.agent
      .post("/api/v1/upload-image")
      .field("folder", "slips")
      .attach("images", await picture(), { filename: "0.jpg", contentType: "image/jpeg" })
      .expect(400)
    expect(upload).not.toHaveBeenCalled()
  })

  it("ไม่มีไฟล์หรือไฟล์ปลอมตอบ 400", async () => {
    const empty = await send([], "slips")
    expect(empty.status).toBe(400)
    expect(empty.body).toEqual({ message: "ไม่พบไฟล์" })

    await send([Buffer.from("ไม่ใช่รูป")], "slips").expect(400)
    expect(upload).not.toHaveBeenCalled()
  })

  it.each([
    ["ทั้งคำขอ", { data: null, error: new Error("storage ล่ม") }],
    ["เฉพาะไฟล์", { data: [missing("slips/x.webp")], error: null }],
  ])("สร้างลิงก์ไม่ได้%s ลบไฟล์ที่เพิ่งอัปโหลดออกจาก bucket เดิม", async (_name, result) => {
    sign.mockResolvedValueOnce(result as SignResult)

    await send([await picture()], "slips").expect(500)

    expect(remove).toHaveBeenCalledExactlyOnceWith(upload.mock.calls.map(([path]) => path))
    expect(bucketsOf(remove)).toEqual(["order-files"])
  })
})

describe("signOrderFiles", () => {
  it("ขอลิงก์ทุก path ในครั้งเดียว อายุ 10 นาที", async () => {
    const [slip, reference] = [orderFilePath("slips"), orderFilePath("references")]

    const urls = await signOrderFiles([slip, reference, slip])

    expect(urls).toEqual(
      new Map([
        [slip, signedUrl(slip)],
        [reference, signedUrl(reference)],
      ]),
    )
    expect(sign).toHaveBeenCalledExactlyOnceWith([slip, reference], 600)
    expect(bucketsOf(sign)).toEqual(["order-files"])
  })

  it("ไม่มี path ไม่เรียก storage", async () => {
    expect(await signOrderFiles([])).toEqual(new Map())
    expect(sign).not.toHaveBeenCalled()
  })

  it("ไฟล์ที่หายไม่ทำให้ไฟล์อื่นเปิดไม่ได้ และไม่จดลิงก์ลง log", async () => {
    const [found, lost] = [orderFilePath("slips"), orderFilePath("slips")]
    sign.mockResolvedValueOnce({ data: [signed(found), missing(lost)], error: null })

    expect(await signOrderFiles([found, lost])).toEqual(new Map([[found, signedUrl(found)]]))

    const logged = JSON.stringify(logs.flatMap((log) => log.mock.calls))
    expect(logged).toContain(lost)
    expect(logged).not.toContain("secret-token")
  })

  it("storage ตอบ error แล้วโยนต่อ", async () => {
    sign.mockResolvedValueOnce({ data: null, error: new Error("storage ล่ม") } as SignResult)
    await expect(signOrderFiles([orderFilePath("slips")])).rejects.toThrow("storage ล่ม")
  })
})

describe("orderFilePathSchema", () => {
  const id = "0b8f7c1e-1111-4222-8333-0123456789ab"

  it.each(["slips", "references"] as const)("รับ path ของ %s", (folder) => {
    expect(orderFilePathSchema(folder).parse(`${folder}/${id}.webp`)).toBe(`${folder}/${id}.webp`)
  })

  it.each([
    `references/${id}.webp`,
    `products/${id}.webp`,
    `slips/${id}-sm.webp`,
    `slips/${id}.png`,
    `slips/${id.toUpperCase()}.webp`,
    `slips/../references/${id}.webp`,
    `slips/sub/${id}.webp`,
    `/slips/${id}.webp`,
    `${id}.webp`,
    `slips/${id}.webp\n`,
    `slips/${id}.webp?token=x`,
    `https://example.supabase.co/storage/v1/object/sign/order-files/slips/${id}.webp?token=x`,
    `https://example.supabase.co/slips/${id}.webp`,
    "",
    null,
  ])("slips ไม่รับ %j", (path) => {
    expect(orderFilePathSchema("slips").safeParse(path).success).toBe(false)
  })

  it("references ไม่รับสลิป", () => {
    expect(orderFilePathSchema("references").safeParse(`slips/${id}.webp`).success).toBe(false)
  })
})

describe("ไฟล์ที่ไม่มีใครใช้", () => {
  const now = new Date("2026-01-03T00:00:00Z")
  const file = (path: string, created_at = "2026-01-01T00:00:00Z") => ({
    name: path.replace(/^.+\//, ""),
    created_at,
  })

  it("ตรวจกับรูปตัวอย่างและสลิปในฐานข้อมูล โดยไม่ลบ", async () => {
    await resetShop()
    const [slipUsed, slipUnused] = [orderFilePath("slips"), orderFilePath("slips")]
    const slipVoided = orderFilePath("slips")
    const [refUsed, refUnused] = [orderFilePath("references"), orderFilePath("references")]
    const recent = orderFilePath("references")
    const createdById = randomUUID()
    await prisma.order.create({
      data: {
        requestId: randomUUID(),
        channel: "STORE",
        fulfillment: "PICKUP",
        dueAt: now,
        itemsTotal: "100.00",
        total: "100.00",
        createdById,
        items: {
          create: {
            type: "CUSTOM",
            name: "เค้กวันเกิด",
            unitPrice: "100.00",
            quantity: 1,
            images: { create: { path: refUsed } },
          },
        },
        payments: {
          create: [
            {
              requestId: randomUUID(),
              kind: "RECEIPT",
              method: "TRANSFER",
              status: "PENDING",
              amount: "50.00",
              slipPath: slipUsed,
              createdById,
            },
            {
              requestId: randomUUID(),
              kind: "RECEIPT",
              method: "TRANSFER",
              status: "VOIDED",
              amount: "50.00",
              slipPath: slipVoided,
              createdById,
            },
            {
              requestId: randomUUID(),
              kind: "RECEIPT",
              method: "CASH",
              status: "CONFIRMED",
              amount: "50.00",
              createdById,
            },
          ],
        },
      },
    })
    const files = {
      slips: [slipUsed, small(slipUsed), slipVoided, slipUnused, small(slipUnused)].map((p) =>
        file(p),
      ),
      references: [
        ...[refUsed, small(refUsed), refUnused, small(refUnused)].map((p) => file(p)),
        file(recent, "2026-01-02T12:00:00Z"),
      ],
    }
    const list = vi
      .spyOn(storage, "list")
      .mockImplementation(
        async (folder) => ({ data: files[folder as keyof typeof files], error: null }) as never,
      )

    expect(await findUnusedOrderFiles(now)).toEqual([
      slipUnused,
      small(slipUnused),
      refUnused,
      small(refUnused),
    ])
    expect(bucketsOf(list)).toEqual(["order-files", "order-files"])
    expect(remove).not.toHaveBeenCalled()
  })

  it.each(["order-files", "images"])("ตรวจ %s ไม่ได้ ยังตรวจอีก bucket ต่อ", async (broken) => {
    await resetShop()
    const list = vi.spyOn(storage, "list").mockImplementation(async function (this: Bucket) {
      const { bucketId } = this as unknown as { bucketId: string }
      return (
        bucketId === broken
          ? { data: null, error: new Error("Bucket not found") }
          : { data: [], error: null }
      ) as never
    })

    await logUnusedImages()

    const other = broken === "images" ? "order-files" : "images"
    expect(new Set(bucketsOf(list))).toEqual(new Set(["images", "order-files"]))
    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining(broken),
      expect.any(Error),
    )
    expect(console.log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(other), "")
  })
})
