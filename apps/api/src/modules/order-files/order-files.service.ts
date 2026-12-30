import { signOrderFiles, smallImagePath } from "../../lib/image-storage"
import { removeUploaded, uploadImages } from "../upload-image/upload-images"

export const uploadOrderFiles = async (files: Express.Multer.File[], folder: string) => {
  const paths = await uploadImages("order-files", files, folder)

  try {
    const urls = await signOrderFiles(paths)
    return paths.map((path) => {
      const url = urls.get(path)
      if (!url) throw new Error(`สร้างลิงก์ของ ${path} ไม่ได้`)
      return { url, path }
    })
  } catch (error) {
    // ผู้ใช้ไม่ได้ path กลับไป ไฟล์จึงไม่มีใครใช้
    await removeUploaded(
      "order-files",
      paths.flatMap((path) => [path, smallImagePath(path)]),
    )
    throw error
  }
}
