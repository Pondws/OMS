import { signOrderFiles, smallImagePath } from "../../lib/image-storage"

/** ลิงก์ของรูปเต็มและรูปเล็ก */
export const signImages = async (orderId: string, paths: string[]) => {
  try {
    return await signOrderFiles(paths.flatMap((path) => [path, smallImagePath(path)]))
  } catch (error) {
    // ดูออเดอร์ต้องทำได้แม้ storage ล่ม และ log เฉพาะข้อความ เพราะตัว error อาจมีลิงก์ติดมา
    const message = error instanceof Error ? error.message : "ไม่ทราบสาเหตุ"
    console.error("[order] สร้างลิงก์รูปไม่ได้", orderId, message)
    return new Map<string, string>()
  }
}
