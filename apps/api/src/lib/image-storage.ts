import { supabase } from "./supabase"

const SIGNED_URL_SECONDS = 10 * 60

const CACHE_SECONDS = {
  images: 365 * 24 * 60 * 60,
  // เริ่มนับตอนโหลดไฟล์ สลิปจึงอยู่ในเบราว์เซอร์ต่อได้ไม่เกินนี้หลังลิงก์หมดอายุ
  "order-files": SIGNED_URL_SECONDS,
}

export type BucketName = keyof typeof CACHE_SECONDS

export const storageBucket = (name: BucketName) => supabase.storage.from(name)

export const imageBucket = () => storageBucket("images")

export const imageUrl = (path: string) => imageBucket().getPublicUrl(path).data.publicUrl

/**
 * ลิงก์ชั่วคราวของไฟล์ใน order-files ตาม path ไฟล์ที่เปิดไม่ได้จะไม่มีใน Map
 * ห้ามเก็บลิงก์ลงฐานข้อมูลหรือ log เพราะใครถือลิงก์ก็เปิดไฟล์ได้
 */
export const signOrderFiles = async (paths: string[]) => {
  const urls = new Map<string, string>()
  if (!paths.length) return urls

  const { data, error } = await storageBucket("order-files").createSignedUrls(
    [...new Set(paths)],
    SIGNED_URL_SECONDS,
  )
  if (error) throw error

  for (const { path, signedUrl, error } of data) {
    if (path && signedUrl) urls.set(path, signedUrl)
    else console.warn("[order-files] สร้างลิงก์ไม่ได้", path, error)
  }
  return urls
}

/** products/<uuid>.webp → products/<uuid>-sm.webp */
export const smallImagePath = (path: string) => path.replace(/\.webp$/, "-sm.webp")

export const uploadWebp = async (bucket: BucketName, path: string, body: Buffer) => {
  const { error } = await storageBucket(bucket).upload(path, body, {
    contentType: "image/webp",
    cacheControl: String(CACHE_SECONDS[bucket]),
  })
  if (error) throw error
}
