import { AuthType } from "@/types/auth-type"

import { authClient } from "./auth-client"

export const authApi = {
  login: (data: AuthType.LoginProps) =>
    authClient.signIn.email({ email: data.email, password: data.password }),

  getMe: () => authClient.getSession(),

  logout: () => authClient.signOut(),
}
