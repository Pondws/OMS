"use client"

import { authApi } from "@/lib/auth-api"
import { useQuery } from "@tanstack/react-query"

export function useMe() {
  return useQuery({
    queryKey: ["auth", "me"],
    queryFn: authApi.getMe,
    retry: false,
  })
}
