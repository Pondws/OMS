import cron from "node-cron"

import { storageBucket, type BucketName } from "../lib/image-storage"
import { prisma } from "../lib/prisma"
import { ORDER_FILE_FOLDERS } from "../modules/order-files/order-files.schema"
import type { UploadFolder } from "../modules/upload-image/upload-image.schema"

const IMAGE_FOLDERS = ["products", "product-categories", "product-sets"] satisfies UploadFolder[]
const PAGE_SIZE = 1000
const MIN_AGE_MS = 24 * 60 * 60 * 1000

const listOldPaths = async (bucket: BucketName, folder: string, now: Date) => {
  const oldPaths: string[] = []

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await storageBucket(bucket).list(folder, {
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

const listOldFiles = async (bucket: BucketName, folders: readonly string[], now: Date) => {
  const oldPaths: string[] = []
  for (const folder of folders) oldPaths.push(...(await listOldPaths(bucket, folder, now)))
  return oldPaths
}

/** ไฟล์ -sm ใช้ตามรูปหลัก */
const withoutUsed = (paths: string[], used: Set<string | null>) =>
  paths.filter((path) => !used.has(path.replace(/-sm\.webp$/, ".webp")))

/** รูปสินค้า หมวดหมู่ และเซ็ตที่เก่ากว่า 24 ชั่วโมงและไม่มีใครใช้ */
export const findUnusedImages = async (now = new Date()) => {
  const oldPaths = await listOldFiles("images", IMAGE_FOLDERS, now)

  // อ่านฐานข้อมูลทีหลัง รูปที่เพิ่งถูกใช้ระหว่างไล่รายการจะได้ไม่ติดมา
  const [images, categories, sets] = await Promise.all([
    prisma.productImage.findMany({ select: { path: true } }),
    prisma.productCategory.findMany({
      where: { imagePath: { not: null } },
      select: { imagePath: true },
    }),
    // รวมเซ็ตที่ลบแล้ว เพราะแถวยังอ้างถึงรูป
    prisma.productSet.findMany({
      where: { imagePath: { not: null } },
      select: { imagePath: true },
    }),
  ])
  const used = new Set([
    ...images.map((i) => i.path),
    ...[...categories, ...sets].map((row) => row.imagePath),
  ])

  return withoutUsed(oldPaths, used)
}

/** สลิปและรูปตัวอย่างเค้กที่เก่ากว่า 24 ชั่วโมงและไม่มีใครใช้ */
export const findUnusedOrderFiles = async (now = new Date()) => {
  const oldPaths = await listOldFiles("order-files", ORDER_FILE_FOLDERS, now)

  // อ่านฐานข้อมูลทีหลังด้วยเหตุผลเดียวกับ findUnusedImages
  const [images, payments] = await Promise.all([
    prisma.orderItemImage.findMany({ select: { path: true } }),
    prisma.payment.findMany({ where: { slipPath: { not: null } }, select: { slipPath: true } }),
  ])
  const used = new Set([...images.map((i) => i.path), ...payments.map((p) => p.slipPath)])

  return withoutUsed(oldPaths, used)
}

const FINDERS = {
  images: findUnusedImages,
  "order-files": findUnusedOrderFiles,
} satisfies Record<BucketName, () => Promise<string[]>>

/** แสดงรายการอย่างเดียว ยังไม่ลบ */
export const logUnusedImages = async () => {
  for (const [bucket, findUnused] of Object.entries(FINDERS)) {
    // bucket ที่ตรวจไม่ได้ต้องไม่ทำให้อีก bucket ไม่ถูกตรวจ
    try {
      const paths = await findUnused()
      console.log(`[unused-images] พบรูปที่ไม่มีใครใช้ใน ${bucket} ${paths.length} ไฟล์`, paths.join("\n"))
    } catch (error) {
      console.error(`[unused-images] ตรวจ ${bucket} ไม่สำเร็จ`, error)
    }
  }
}

export const startUnusedImagesJob = () =>
  cron.schedule("0 3 * * *", () => logUnusedImages(), { timezone: "Asia/Bangkok" })
