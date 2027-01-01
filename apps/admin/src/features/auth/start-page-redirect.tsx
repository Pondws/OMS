"use client"

import { redirect } from "next/navigation"

import { Loading } from "@/components/shared/loading"
import { useMe } from "@/hooks/use-me"
import { getStartPage } from "@/lib/start-page"

/** ต้องอยู่ใน `AuthGuard` ซึ่งดูแลกรณียังไม่ล็อกอินและโหลดสิทธิ์ไม่สำเร็จ */
export function StartPageRedirect() {
  const { data, isFetching } = useMe()

  // สิทธิ์ที่จำไว้อาจเป็นของบัญชีก่อน จึงรอของใหม่ให้เสร็จก่อน
  if (!data || isFetching) return <Loading />

  redirect(getStartPage(data.permissions))
}
