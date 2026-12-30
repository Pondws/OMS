import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { APIError, createAuthMiddleware } from "better-auth/api"

import { Status, UserRole } from "../../generated/prisma/client"
import { FRONTEND_URL } from "../config"
import { prisma } from "./prisma"

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  user: {
    additionalFields: {
      role: { type: Object.values(UserRole), input: false },
      status: { type: Object.values(Status), input: false },
    },
  },
  hooks: {
    // ลบ session ของบัญชีที่ปิดแล้วก่อนทุก endpoint รวมถึง getSession ที่ authenticate เรียก
    // ถ้าปล่อยให้ get-session ตอบว่ายังล็อกอินอยู่ หน้าเว็บจะวนระหว่าง /login กับหน้าแรก
    before: createAuthMiddleware(async (ctx) => {
      const { sessionToken } = ctx.context.authCookies
      const token = await ctx.getSignedCookie(sessionToken.name, ctx.context.secret)
      if (token) {
        await prisma.session.deleteMany({ where: { token, user: { status: "INACTIVE" } } })
      }
    }),
  },
  databaseHooks: {
    session: {
      create: {
        // ทำงานหลังตรวจรหัสผ่านแล้ว คนที่ไม่รู้รหัสจึงไม่รู้ว่ามีบัญชีนี้
        before: async ({ userId }) => {
          const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { status: true },
          })
          if (user?.status === "INACTIVE") {
            throw new APIError("FORBIDDEN", {
              code: "ACCOUNT_DISABLED",
              message: "บัญชีนี้ถูกปิดใช้งาน กรุณาติดต่อแอดมิน",
            })
          }
        },
      },
    },
  },
  trustedOrigins: [FRONTEND_URL],
  advanced: {
    database: {
      generateId: "uuid",
    },
  },
})
