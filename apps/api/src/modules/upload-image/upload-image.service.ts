import { randomUUID } from "node:crypto"

import { imageBucket, imageUrl, smallImagePath, uploadWebp } from "../../lib/image-storage"
import { processImage } from "./process-image"

const removeUploaded = async (paths: string[]) => {
  try {
    const { error } = await imageBucket().remove(paths)
    if (error) throw error
  } catch (error) {
    console.error("[upload-image] ลบรูปที่ค้างไม่สำเร็จ", paths, error)
  }
}

export const uploadImageService = async (files: Express.Multer.File[], folder: string) => {
  // แปลงให้ผ่านทุกไฟล์ก่อน ถ้ามีไฟล์เสียจะได้ยังไม่อัปโหลดอะไรเลย
  const images = []
  for (const file of files) {
    images.push({ path: `${folder}/${randomUUID()}.webp`, ...(await processImage(file.buffer)) })
  }

  const attempted: string[] = []
  const upload = (path: string, body: Buffer) => {
    // จดก่อนส่ง เพราะไฟล์อาจขึ้นไปแล้วแม้คำขอจะล้มเหลว
    attempted.push(path)
    return uploadWebp(path, body)
  }

  try {
    for (const { path, large, small } of images) {
      await upload(path, large)
      await upload(smallImagePath(path), small)
    }
  } catch (error) {
    await removeUploaded(attempted)
    throw error
  }

  return images.map(({ path }) => ({ url: imageUrl(path), path }))
}
