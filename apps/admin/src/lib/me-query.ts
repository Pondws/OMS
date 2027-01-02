import { queryOptions, type QueryClient } from "@tanstack/react-query"
import axios from "axios"

import { apiClient } from "./api-client"
import { authApi } from "./auth-api"
import { clearListQueries } from "./list-path"

export const meQuery = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: authApi.getMe,
  retry: false,
  // ทุกปุ่มที่เช็กสิทธิ์อ่านจากที่นี่ ถ้าไม่ตั้งไว้จะเรียก API ใหม่ทุกครั้งที่เปลี่ยนหน้า
  staleTime: 60_000,
  // อีกแท็บอาจเปลี่ยนบัญชีไปแล้ว
  refetchOnWindowFocus: "always",
})

/** ล้างทุกอย่างของบัญชีเดิม บัญชีถัดไปในเครื่องเดียวกันจะได้ไม่เห็น */
export async function clearSession(queryClient: QueryClient) {
  await queryClient.cancelQueries({ queryKey: meQuery.queryKey })
  // ไม่ใช้ clear() เพราะ AuthGuard ต้องเห็นค่า null ถึงจะซ่อนหน้าทันที
  queryClient.setQueryData(meQuery.queryKey, null)
  queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== meQuery.queryKey[0] })
  clearListQueries()
}

/** ได้ 403 แปลว่าสิทธิ์ที่จำไว้อาจเก่า เช่น เพิ่งถูกเปลี่ยน role */
export function reloadPermissionsOnForbidden(queryClient: QueryClient) {
  const id = apiClient.interceptors.response.use(undefined, (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 403) {
      void queryClient.invalidateQueries({ queryKey: meQuery.queryKey })
    }
    return Promise.reject(error)
  })
  return () => apiClient.interceptors.response.eject(id)
}
