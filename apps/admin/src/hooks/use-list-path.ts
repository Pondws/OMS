import { usePathname, useSearchParams } from "next/navigation"
import { useEffect, useSyncExternalStore } from "react"

import { useMe } from "@/hooks/use-me"
import { getListPath, saveListQuery } from "@/lib/list-path"

// ค่าเปลี่ยนเฉพาะตอนอยู่หน้ารายการ ซึ่งไม่มีลิงก์กลับไปหาตัวเอง
const subscribe = () => () => {}

/** path สำหรับกลับไปรายการโดยคงตัวกรองไว้ ส่วนเมนูใช้ path เปล่า เพื่อเริ่มรายการใหม่ */
export function useListPath(path: string) {
  const userId = useMe().data?.id
  return useSyncExternalStore(
    subscribe,
    () => getListPath(userId, path),
    () => path,
  )
}

/** เรียกที่ layout ที่เดียว รายการใหม่จึงถูกจำเอง */
export function useRememberListQuery() {
  const userId = useMe().data?.id
  const pathname = usePathname()
  const query = useSearchParams().toString()

  useEffect(() => saveListQuery(userId, pathname, query), [userId, pathname, query])
}
