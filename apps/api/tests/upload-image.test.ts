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

import { findUnusedImages } from "../src/jobs/unused-images"
import { imageBucket } from "../src/lib/image-storage"
import {
  categoryImagePath,
  createCategory,
  imagePath,
  login,
  prisma,
  resetShop,
  setImagePath,
} from "./helpers/db"

let agent: Awaited<ReturnType<typeof login>>["agent"]

// ไม่มีเทสต์ไหนเรียก Supabase จริง
const storage = Object.getPrototypeOf(imageBucket()) as ReturnType<typeof imageBucket>
const ok = { data: {}, error: null } as never
let upload: MockInstance<typeof storage.upload>
let remove: MockInstance<typeof storage.remove>

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(() => {
  upload = vi.spyOn(storage, "upload").mockResolvedValue(ok)
  remove = vi.spyOn(storage, "remove").mockResolvedValue(ok)
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.spyOn(console, "error").mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

const picture = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "#c08040" } })

const send = (files: Buffer[], contentType = "image/jpeg", folder = "products") =>
  files.reduce(
    (req, file, i) => req.attach("images", file, { filename: `รูป${i}.jpg`, contentType }),
    agent.post("/api/v1/upload-image").field("folder", folder),
  )

describe("POST /upload-image", () => {
  it("หมุนตาม EXIF แปลงเป็น WebP สองขนาด และตั้ง cache 1 ปี", async () => {
    // orientation 6 = ภาพถ่ายแนวตั้งที่เก็บเป็นแนวนอน
    const photo = await picture(2000, 1000).withMetadata({ orientation: 6 }).jpeg().toBuffer()
    const res = await send([photo])

    expect(res.status).toBe(200)
    const [{ path, url }] = res.body.data
    expect(path).toMatch(/^products\/[0-9a-f-]{36}\.webp$/)
    expect(url).toMatch(new RegExp(`/images/${path}$`))

    expect(upload.mock.calls.map(([p]) => p)).toEqual([path, path.replace(".webp", "-sm.webp")])
    const sizes = []
    for (const [, body, options] of upload.mock.calls) {
      expect(options).toEqual({ contentType: "image/webp", cacheControl: "31536000" })
      const { format, width, height, exif } = await sharp(body as Buffer).metadata()
      expect({ format, exif }).toEqual({ format: "webp", exif: undefined })
      sizes.push([width, height])
    }
    expect(sizes).toEqual([
      [800, 1600],
      [200, 400],
    ])
  })

  it("รูปหมวดหมู่เก็บในโฟลเดอร์ product-categories", async () => {
    const file = await picture(10, 10).jpeg().toBuffer()
    const res = await send([file], "image/jpeg", "product-categories").expect(200)
    expect(res.body.data[0].path).toMatch(/^product-categories\/[0-9a-f-]{36}\.webp$/)
    expect(upload.mock.calls[0][0]).toBe(res.body.data[0].path)
  })

  it("ไม่ขยายรูปที่เล็กอยู่แล้ว", async () => {
    await send([await picture(300, 200).png().toBuffer()], "image/png").expect(200)
    for (const [, body] of upload.mock.calls) {
      expect(await sharp(body as Buffer).metadata()).toMatchObject({ width: 300, height: 200 })
    }
  })

  it("ไฟล์ปลอมปนมาตอบ 400 และไม่อัปโหลดไฟล์ไหนเลย", async () => {
    const res = await send([await picture(10, 10).jpeg().toBuffer(), Buffer.from("ไม่ใช่รูป")])
    expect(res.status).toBe(400)
    expect(res.body.message).toContain("ไฟล์รูปไม่ถูกต้อง")
    expect(upload).not.toHaveBeenCalled()
  })

  it.each(["image/gif", "image/jpeg"])("GIF ที่ส่งมาเป็น %s ตอบ 400", async (contentType) => {
    const gif = await picture(10, 10).gif().toBuffer()
    await send([gif], contentType).expect(400)
    expect(upload).not.toHaveBeenCalled()
  })

  it("อัปโหลดรูปของเซ็ตได้", async () => {
    const res = await send([await picture(10, 10).jpeg().toBuffer()], "image/jpeg", "product-sets")
    expect(res.status).toBe(200)
    expect(res.body.data[0].path).toMatch(/^product-sets\/[0-9a-f-]{36}\.webp$/)
  })

  it("ไฟล์เกิน 5 MB ตอบ 400", async () => {
    const res = await send([Buffer.alloc(5 * 1024 * 1024 + 1)])
    expect(res.status).toBe(400)
    expect(res.body.message).toBe("รูปต้องมีขนาดไม่เกิน 5 MB")
  })

  it("เกิน 10 ไฟล์ตอบ 400", async () => {
    const res = await send(Array(11).fill(await picture(10, 10).jpeg().toBuffer()))
    expect(res.status).toBe(400)
    expect(res.body.message).toBe("อัปโหลดได้ครั้งละไม่เกิน 10 รูป")
  })

  it("พังกลางทางแล้วลบทุกไฟล์ที่ส่งไป", async () => {
    const file = await picture(10, 10).jpeg().toBuffer()
    upload
      .mockResolvedValueOnce(ok)
      .mockResolvedValueOnce(ok)
      .mockResolvedValueOnce({ data: null, error: new Error("storage ล่ม") } as never)

    await send([file, file]).expect(500)
    expect(upload).toHaveBeenCalledTimes(3)
    expect(remove).toHaveBeenCalledExactlyOnceWith(upload.mock.calls.map(([path]) => path))
  })
})

describe("findUnusedImages", () => {
  it("คืนเฉพาะรูปที่เก่ากว่า 24 ชั่วโมงและไม่มีใครใช้ โดยไม่ลบ", async () => {
    await resetShop()
    const [used, unused, recent] = [imagePath(), imagePath(), imagePath()]
    const [categoryUsed, categoryUnused] = [categoryImagePath(), categoryImagePath()]
    const [setUsed, deletedSetUsed, setUnused] = [setImagePath(), setImagePath(), setImagePath()]
    const category = await createCategory()
    await prisma.productCategory.update({
      where: { id: category.id },
      data: { imagePath: categoryUsed },
    })
    await prisma.product.create({
      data: {
        name: "เค้ก",
        slug: "cake",
        categoryId: category.id,
        images: { create: { path: used, url: used } },
      },
    })
    await prisma.productSet.createMany({
      data: [
        { name: "เซ็ต", price: "590.00", imagePath: setUsed },
        { name: "เซ็ตที่ลบ", price: "590.00", imagePath: deletedSetUsed, deletedAt: new Date() },
      ],
    })

    const now = new Date("2026-01-03T00:00:00Z")
    const file = (path: string, created_at: string | null) => ({
      name: path.replace(/^.+\//, ""),
      created_at,
    })
    const small = (path: string) => path.replace(".webp", "-sm.webp")
    const old = "2026-01-01T00:00:00Z"
    // หน้าแรกเต็ม 1000 รายการ เพื่อให้ต้องอ่านหน้าถัดไป
    const list = vi
      .spyOn(storage, "list")
      .mockResolvedValueOnce({ data: Array(1000).fill(file("folder", null)), error: null } as never)
      .mockResolvedValueOnce({
        data: [
          ...[used, small(used), unused, small(unused)].map((p) => file(p, old)),
          file(recent, "2026-01-02T12:00:00Z"),
        ],
        error: null,
      } as never)
      .mockResolvedValueOnce({
        data: [categoryUsed, small(categoryUsed), categoryUnused, small(categoryUnused)].map((p) =>
          file(p, old),
        ),
        error: null,
      } as never)
      .mockResolvedValueOnce({
        data: [setUsed, small(setUsed), deletedSetUsed, setUnused].map((p) => file(p, old)),
        error: null,
      } as never)

    expect(await findUnusedImages(now)).toEqual([
      unused,
      small(unused),
      categoryUnused,
      small(categoryUnused),
      setUnused,
    ])
    expect(list.mock.calls.map(([folder]) => folder)).toEqual([
      "products",
      "products",
      "product-categories",
      "product-sets",
    ])
    expect(remove).not.toHaveBeenCalled()
  })
})
