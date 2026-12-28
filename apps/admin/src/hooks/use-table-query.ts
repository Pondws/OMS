"use client"

import { useSearchParams } from "next/navigation"

import { Helper } from "@/lib/helper-function"

export function useTableQuery() {
  const searchParams = useSearchParams()

  const queryValues = {
    // ...defaultValues,
    ...Object.fromEntries(
      Array.from(searchParams.entries()).map(([key, value]) => [
        key,
        key === "page" || key === "limit" ? Number(value) : value,
      ]),
    ),
  }

  const updateQuery = (values: Record<string, unknown>) => {
    // อ่านจาก URL ตรง ๆ เพราะ searchParams อาจยังไม่อัปเดตเมื่อเรียกติดกัน
    const current = Object.fromEntries(new URLSearchParams(window.location.search))

    const final = {
      // ...defaultValues,
      ...current,
      ...values,
    }

    const query = Helper.createQueryString(final)

    // เปลี่ยนแค่ query string จึงไม่ต้องขอหน้าใหม่จาก server
    window.history.replaceState(null, "", `?${query}`)
  }

  return {
    queryValues,
    updateQuery,
  }
}
