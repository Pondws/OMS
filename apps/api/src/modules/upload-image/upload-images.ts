import { randomUUID } from "node:crypto"

import { BucketName, smallImagePath, storageBucket, uploadWebp } from "../../lib/image-storage"
import { processImage } from "./process-image"

export const removeUploaded = async (bucket: BucketName, paths: string[]) => {
  try {
    const { error } = await storageBucket(bucket).remove(paths)
    if (error) throw error
  } catch (error) {
    console.error("[upload-image] ลบรูปที่ค้างไม่สำเร็จ", bucket, paths, error)
  }
}

/** อัปโหลดทุกไฟล์ หรือไม่เหลือไฟล์ไหนไว้เลย คืน path ของรูปหลักตามลำดับไฟล์ */
export const uploadImages = async (
  bucket: BucketName,
  files: Express.Multer.File[],
  folder: string,
) => {
  // แปลงให้ผ่านทุกไฟล์ก่อน ถ้ามีไฟล์เสียจะได้ยังไม่อัปโหลดอะไรเลย
  const images = []
  for (const file of files) {
    images.push({ path: `${folder}/${randomUUID()}.webp`, ...(await processImage(file.buffer)) })
  }

  const attempted: string[] = []
  const upload = (path: string, body: Buffer) => {
    // จดก่อนส่ง เพราะไฟล์อาจขึ้นไปแล้วแม้คำขอจะล้มเหลว
    attempted.push(path)
    return uploadWebp(bucket, path, body)
  }

  try {
    for (const { path, large, small } of images) {
      await upload(path, large)
      await upload(smallImagePath(path), small)
    }
  } catch (error) {
    await removeUploaded(bucket, attempted)
    throw error
  }

  return images.map(({ path }) => path)
}
