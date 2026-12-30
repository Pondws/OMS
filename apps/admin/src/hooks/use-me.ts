"use client"

import { useQuery } from "@tanstack/react-query"

import { meQuery } from "@/lib/me-query"
import { hasPermission, type Feature, type RequiredLevel } from "@/lib/permissions"

export const useMe = () => useQuery(meQuery)

/** เช่น `useCan("product", "edit")` ยังโหลดสิทธิ์ไม่ได้ถือว่าไม่มีสิทธิ์ */
export const useCan = (feature: Feature, level: RequiredLevel) =>
  hasPermission(useMe().data?.permissions, feature, level)
