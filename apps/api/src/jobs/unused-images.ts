import cron from "node-cron"

import { imageBucket } from "../lib/image-storage"
import { prisma } from "../lib/prisma"

const FOLDER = "products"
const PAGE_SIZE = 1000
const MIN_AGE_MS = 24 * 60 * 60 * 1000

/** รูปใน products/ ที่เก่ากว่า 24 ชั่วโมงและไม่มีสินค้าไหนใช้ */
export const findUnusedImages = async (now = new Date()) => {
  const oldPaths: string[] = []

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await imageBucket().list(FOLDER, {
      limit: PAGE_SIZE,
      offset,
      sortBy: { column: "name", order: "asc" },
    })
    if (error) throw error

    for (const file of data) {
      // โฟลเดอร์ย่อยไม่มี created_at
      if (file.created_at && now.getTime() - Date.parse(file.created_at) > MIN_AGE_MS) {
        oldPaths.push(`${FOLDER}/${file.name}`)
      }
    }
    if (data.length < PAGE_SIZE) break
  }

  // อ่านฐานข้อมูลทีหลัง รูปที่เพิ่งถูกใช้ระหว่างไล่รายการจะได้ไม่ติดมา
  const images = await prisma.productImage.findMany({ select: { path: true } })
  const used = new Set(images.map((i) => i.path))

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
