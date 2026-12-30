import { MAX_IMAGE_MB } from "@/lib/upload-image-api"

/** แยกรูปที่อัปโหลดได้ พร้อมเหตุผลของรูปที่ถูกตัดออก */
export const pickImages = (picked: File[], remaining: number) => {
  const isTooLarge = (file: File) => file.size > MAX_IMAGE_MB * 1024 * 1024
  const tooLarge = picked.filter(isTooLarge)
  const allowed = picked.filter((file) => !isTooLarge(file))

  const problems: string[] = []
  if (tooLarge.length > 0) {
    const names = tooLarge.map(({ name }) => name).join(", ")
    problems.push(`รูปต้องมีขนาดไม่เกิน ${MAX_IMAGE_MB} MB: ${names}`)
  }
  if (allowed.length > remaining) {
    problems.push(`เพิ่มได้อีก ${remaining} รูป รูปที่เกินไม่ถูกอัปโหลด`)
  }
  return { files: allowed.slice(0, remaining), problems }
}
