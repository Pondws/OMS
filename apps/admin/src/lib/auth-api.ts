import { z } from "zod"

import { AuthType } from "@/types/auth-type"

import { apiClient } from "./api-client"
import { authClient } from "./auth-client"
import { permissionsSchema } from "./permissions"

const meResponse = z.object({
  data: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    permissions: permissionsSchema,
  }),
})

export const authApi = {
  login: (data: AuthType.LoginProps) =>
    authClient.signIn.email({ email: data.email, password: data.password }),

  /** `null` = ยังไม่ได้ล็อกอิน */
  getMe: async () => {
    // หน้า /login เรียกด้วย ถ้าปล่อยให้ 401 เป็น error จะโหลด /login ซ้ำไม่จบ
    const res = await apiClient.get("/me", {
      validateStatus: (status) => (status >= 200 && status < 300) || status === 401,
    })
    return res.status === 401 ? null : meResponse.parse(res.data).data
  },

  logout: () => authClient.signOut(),
}
