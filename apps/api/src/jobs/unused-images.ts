import cron from "node-cron"

import { imageBucket } from "../lib/image-storage"
import { prisma } from "../lib/prisma"
import type { UploadFolder } from "../modules/upload-image/upload-image.schema"

const FOLDERS = ["products", "product-categories"] satisfies UploadFolder[]
const PAGE_SIZE = 1000
const MIN_AGE_MS = 24 * 60 * 60 * 1000

const listOldPaths = async (folder: UploadFolder, now: Date) => {
  const oldPaths: string[] = []

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await imageBucket().list(folder, {
      limit: PAGE_SIZE,
      offset,
      sortBy: { column: "name", order: "asc" },
    })
    if (error) throw error

    for (const file of data) {
      // โฟลเดอร์ย่อยไม่มี created_at
      if (file.created_at && now.getTime() - Date.parse(file.created_at) > MIN_AGE_MS) {
        oldPaths.push(`${folder}/${file.name}`)
      }
    }
    if (data.length < PAGE_SIZE) return oldPaths
  }
}

/** รูปสินค้าและหมวดหมู่ที่เก่ากว่า 24 ชั่วโมงและไม่มีใครใช้ */
export const findUnusedImages = async (now = new Date()) => {
  const oldPaths: string[] = []
  for (const folder of FOLDERS) oldPaths.push(...(await listOldPaths(folder, now)))

  // อ่านฐานข้อมูลทีหลัง รูปที่เพิ่งถูกใช้ระหว่างไล่รายการจะได้ไม่ติดมา
  const [images, categories] = await Promise.all([
    prisma.productImage.findMany({ select: { path: true } }),
    prisma.productCategory.findMany({
      where: { imagePath: { not: null } },
      select: { imagePath: true },
    }),
  ])
  const used = new Set([...images.map((i) => i.path), ...categories.map((c) => c.imagePath)])

  // ไฟล์ -sm ใช้ตามรูปหลัก
  return oldPaths.filter((path) => !used.has(path.replace(/-sm\.webp$/, ".webp")))
}

/** แสดงรายการอย่างเดียว ยังไม่ลบ */
export const startUnusedImagesJob = () =>
  cron.schedule(
    "0 3 * * *",
    async () => {
      try {
        const paths = await findUnusedImages()
        console.log(`[unused-images] พบรูปที่ไม่มีใครใช้ ${paths.length} ไฟล์`, paths.join("\n"))
      } catch (error) {
        console.error("[unused-images] ตรวจไม่สำเร็จ", error)
      }
    },
    { timezone: "Asia/Bangkok" },
  )
