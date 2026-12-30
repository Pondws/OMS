import { fromNodeHeaders } from "better-auth/node"
import { NextFunction, Request, Response } from "express"

import { auth } from "../lib/auth"

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { response: session, headers } = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
      returnHeaders: true,
    })
    // getSession ต่ออายุแค่ในฐานข้อมูล ถ้าไม่ส่ง cookie ใหม่ด้วย ผู้ใช้จะหลุดหลังล็อกอิน 7 วันแม้ใช้งานทุกวัน
    for (const cookie of headers.getSetCookie()) res.append("Set-Cookie", cookie)

    // บัญชีอาจถูกปิดหลัง hook ใน lib/auth.ts ลบ session ไปแล้ว แต่ก่อนอ่าน session
    if (!session || session.user.status !== "ACTIVE") {
      return res.status(401).json({ message: "Unauthorized" })
    }

    const { id, name, email, role } = session.user
    req.user = { id, name, email, role }

    next()
  } catch (error) {
    next(error)
  }
}
