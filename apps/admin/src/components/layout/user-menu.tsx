"use client"

import { useRouter } from "next/navigation"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ChevronsUpDown, LogOut, User } from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useAskBeforeLeave } from "@/hooks/use-leave-guard"
import { useMe } from "@/hooks/use-me"
import { authApi } from "@/lib/auth-api"
import { getInitial } from "@/lib/get-initial"
import { clearSession } from "@/lib/me-query"
import { clearPendingRequests } from "@/lib/pending-request"

export function UserMenu() {
  const router = useRouter()
  const { isMobile } = useSidebar()
  const queryClient = useQueryClient()
  const askBeforeLeave = useAskBeforeLeave()
  const { data } = useMe()
  const name = data?.name ?? ""
  const email = data?.email ?? ""
  const initial = getInitial(name)

  const logout = useMutation({
    mutationFn: authApi.logout,
    onSuccess: async () => {
      await clearSession(queryClient)
      if (data) clearPendingRequests(data.id)
      toast.success("ออกจากระบบเรียบร้อย")
      router.replace("/login")
    },
    onError: () => toast.error("ทำไม่สำเร็จ ลองอีกครั้ง"),
  })

  const avatar = (
    <Avatar className="h-8 w-8 rounded-lg">
      <AvatarFallback aria-hidden className="rounded-lg">
        {initial || <User className="size-4" />}
      </AvatarFallback>
    </Avatar>
  )

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="data-[open=true]:bg-sidebar-accent data-[open=true]:text-sidebar-accent-foreground"
              />
            }
          >
            {avatar}
            <span className="sr-only">เมนูผู้ใช้</span>
            <div className="grid flex-1 text-left text-sm">
              <span className="truncate font-medium">{name}</span>
              <span className="truncate">{email}</span>
            </div>
            <ChevronsUpDown className="ml-auto size-4" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={isMobile ? 4 : 16}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  {avatar}
                  <span className="truncate font-medium">{name}</span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={logout.isPending}
                onClick={() => askBeforeLeave(() => logout.mutate())}
              >
                <LogOut />
                {logout.isPending ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
