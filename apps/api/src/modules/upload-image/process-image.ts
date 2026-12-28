import sharp from "sharp"

import { AppError } from "../../errors/app-error"

const ALLOWED_FORMATS = ["jpeg", "png", "webp"]
const MAX_PIXELS = 60_000_000 // กันไฟล์เล็กที่คลายออกมาแล้วกินหน่วยความจำมาก
const LARGE = 1600
const SMALL = 400

const toWebp = (input: Buffer, size: number) =>
  sharp(input, { limitInputPixels: MAX_PIXELS })
    .rotate() // หมุนตาม EXIF
    .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
    .webp()
    .toBuffer()

/** ตรวจจากเนื้อไฟล์จริง แล้วแปลงเป็น WebP สองขนาด (ข้อมูลแฝง เช่น GPS จะถูกตัดออก) */
export const processImage = async (input: Buffer) => {
  try {
    const { format } = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata()
    if (ALLOWED_FORMATS.includes(format)) {
      return { large: await toWebp(input, LARGE), small: await toWebp(input, SMALL) }
    }
  } catch (error) {
    console.warn("[upload-image] อ่านรูปไม่ได้", error)
  }
  throw new AppError(400, "ไฟล์รูปไม่ถูกต้องหรือใหญ่เกินไป รองรับเฉพาะ JPG, PNG, WEBP")
}
