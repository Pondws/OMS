import { authClient } from "./auth-client"
import { AuthType } from "@/types/auth-type"

export const authApi = {
  login: (data: AuthType.LoginProps) =>
    authClient.signIn.email({ email: data.email, password: data.password }),

  getMe: () => authClient.getSession(),

  logout: () => authClient.signOut(),
}
