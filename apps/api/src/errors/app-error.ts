export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    /** ช่องที่ผู้ใช้ต้องแก้ ตอบใน `errors` รูปแบบเดียวกับ validation */
    public field?: string,
    /** ข้อมูลที่หน้าเว็บใช้เสนอทางแก้ ตอบใน `data` */
    public data?: object,
    /** รหัสให้หน้าเว็บแยกสาเหตุโดยไม่ต้องอ่านข้อความ ตอบใน `code` */
    public code?: "STALE",
  ) {
    super(message)
    this.name = "AppError"
    Object.setPrototypeOf(this, AppError.prototype)
  }
}

/** ใช้เฉพาะเมื่อโหลดข้อมูลล่าสุดแล้วแก้ต่อได้ เพราะหน้าเว็บจะเสนอปุ่มที่แทนที่ค่าที่ผู้ใช้กรอก */
export const staleError = (message: string) =>
  new AppError(409, message, undefined, undefined, "STALE")
