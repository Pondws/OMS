"use client"

import { useQuery } from "@tanstack/react-query"

import { authApi } from "@/lib/auth-api"

export function useMe() {
  return useQuery({
    queryKey: ["auth", "me"],
    queryFn: authApi.getMe,
    retry: false,
  })
}
