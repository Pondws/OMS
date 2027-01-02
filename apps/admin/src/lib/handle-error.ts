import axios, { AxiosError } from "axios"

const AUTH_ERROR_MESSAGE: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  INVALID_EMAIL: "รูปแบบอีเมลไม่ถูกต้อง",
  ACCOUNT_DISABLED: "บัญชีนี้ถูกปิดใช้งาน กรุณาติดต่อแอดมิน",
}

const getAuthErrorMessage = (error: unknown) => {
  if (!(error instanceof Error) || !("status" in error) || !("error" in error)) return undefined
  if (error.status === 429) return "ลองบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่"

  const code = (error.error as { code?: string } | null)?.code
  return code ? AUTH_ERROR_MESSAGE[code] : undefined
}

export const isConflictError = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 409

/** 409 ที่โหลดข้อมูลล่าสุดแล้วแก้ต่อได้ ต่างจากค่าซ้ำซึ่งโหลดใหม่ไม่ช่วยอะไร */
export const isReloadableConflict = (error: unknown) =>
  axios.isAxiosError<{ code?: string }>(error) &&
  isConflictError(error) &&
  error.response?.data?.code === "STALE"

/** ใช้กับหน้าที่ id มาจาก URL ซึ่งแก้เองได้ ถ้าไม่ใช่ uuid API จะตอบ 400 */
export const isNotFoundError = (error: unknown) =>
  axios.isAxiosError(error) && [400, 404].includes(error.response?.status ?? 0)

/** ไม่รู้ว่า API บันทึกไปแล้วหรือยัง ต่างจาก 4xx ที่ปฏิเสธแน่นอน */
export const isResultUnknown = (error: unknown) =>
  !axios.isAxiosError(error) || !error.response || error.response.status >= 500

/** ทุกช่องที่ API บอกว่าผิด `field` ของรายการย่อยเป็นแบบ "groups.0.name" */
export const getFieldErrors = (error: unknown) =>
  axios.isAxiosError<{ errors?: { field: string; message: string }[] }>(error)
    ? (error.response?.data?.errors ?? [])
    : []

export const getFieldError = (error: unknown, field: string) =>
  getFieldErrors(error).find((item) => item.field === field)?.message

export const handleError = (
  error?: unknown,
  defaultErrorMessage = "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง",
) => {
  if (error && (error as AxiosError).isAxiosError) {
    const axiosError = error as AxiosError<{ message?: string }>
    if (axiosError.code === AxiosError.ETIMEDOUT) return axiosError.message
    return axiosError.response?.data?.message || defaultErrorMessage
  }

  return getAuthErrorMessage(error) ?? defaultErrorMessage
}
