import { AxiosError } from "axios"

const AUTH_ERROR_MESSAGE: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  INVALID_EMAIL: "รูปแบบอีเมลไม่ถูกต้อง",
}

const getAuthErrorMessage = (error: unknown) => {
  if (!(error instanceof Error) || !("status" in error) || !("error" in error)) return undefined
  if (error.status === 429) return "ลองบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่"

  const code = (error.error as { code?: string } | null)?.code
  return code ? AUTH_ERROR_MESSAGE[code] : undefined
}

export const handleError = (
  error?: unknown,
  defaultErrorMessage = "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง",
) => {
  if (error && (error as AxiosError).isAxiosError) {
    const axiosError = error as AxiosError<{ error?: string; message?: string }>
    return (
      axiosError.response?.data?.message || axiosError.response?.data?.error || defaultErrorMessage
    )
  }

  return getAuthErrorMessage(error) ?? defaultErrorMessage
}
