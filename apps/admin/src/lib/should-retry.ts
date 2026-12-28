import axios, { AxiosError } from "axios"

const MAX_RETRIES = 2

export const shouldRetry = (failureCount: number, error: unknown) => {
  if (axios.isAxiosError(error)) {
    // ผู้ใช้รอมานานแล้ว ให้เห็น error แล้วกดลองใหม่เอง
    if (error.code === AxiosError.ETIMEDOUT) return false

    const status = error.response?.status
    if (status && status >= 400 && status < 500) return false
  }

  return failureCount < MAX_RETRIES
}
