export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    /** ช่องที่ผู้ใช้ต้องแก้ ตอบใน `errors` รูปแบบเดียวกับ validation */
    public field?: string,
    /** ข้อมูลที่หน้าเว็บใช้เสนอทางแก้ ตอบใน `data` */
    public data?: object,
  ) {
    super(message)
    this.name = "AppError"
    Object.setPrototypeOf(this, AppError.prototype)
  }
}
