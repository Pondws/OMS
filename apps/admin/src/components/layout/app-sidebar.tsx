"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ChevronRight, ChevronsUpDown, LogOut, Settings } from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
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
  SidebarBase,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useMe } from "@/hooks/use-me"
import { authApi } from "@/lib/auth-api"
import { findActiveUrl } from "@/lib/find-active-url"

import { LAYOUT_OPTIONS } from "./layout-options"

type MenuItem = (typeof LAYOUT_OPTIONS)[number]["menus"][number]

const MENU_URLS = LAYOUT_OPTIONS.flatMap((g) => g.menus).flatMap((m) =>
  m.items ? m.items.map((i) => i.url) : m.url ? [m.url] : [],
)

function CollapsedSubMenu({
  menu,
  activeUrl,
  isParentActive,
}: {
  menu: MenuItem
  activeUrl: string | undefined
  isParentActive: boolean
}) {
  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger render={<SidebarMenuButton isActive={isParentActive} />}>
          {menu.icon && <menu.icon strokeWidth={isParentActive ? 2.5 : 2} />}
          <span>{menu.title}</span>
        </DropdownMenuTrigger>

        <DropdownMenuContent side="right" align="start" sideOffset={16} className="min-w-42">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{menu.title}</DropdownMenuLabel>
            {menu.items?.map((item) => {
              const isActive = item.url === activeUrl
              return (
                <DropdownMenuItem
                  key={item.id}
                  render={<Link href={item.url} />}
                  className={isActive ? "bg-accent font-medium" : ""}
                >
                  <item.icon strokeWidth={isActive ? 2.5 : 2} />
                  {item.title}
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}

export function AppSidebar() {
  const router = useRouter()
  const { isMobile, state } = useSidebar()
  const isIconMode = state === "collapsed" && !isMobile
  const { data } = useMe()
  const pathname = usePathname()
  const activeUrl = findActiveUrl(MENU_URLS, pathname)
  const queryClient = useQueryClient()
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>(() => {
    const parentId = findParentMenuId(activeUrl)
    return parentId ? { [parentId]: true } : {}
  })

  function findParentMenuId(url: string | undefined) {
    if (!url) return undefined
    return LAYOUT_OPTIONS.flatMap((g) => g.menus).find(
      (m) => m.url === url || m.items?.some((i) => i.url === url),
    )?.id
  }

  const [prevActiveUrl, setPrevActiveUrl] = useState(activeUrl)
  if (activeUrl !== prevActiveUrl) {
    setPrevActiveUrl(activeUrl)
    const parentId = findParentMenuId(activeUrl)
    if (parentId && !openMenus[parentId]) {
      setOpenMenus((prev) => ({ ...prev, [parentId]: true }))
    }
  }

  const handleMenuOpenChange = (menuId: string, open: boolean) => {
    setOpenMenus((prev) => ({
      ...prev,
      [menuId]: open,
    }))
  }

  const handleLogout = useMutation({
    mutationFn: authApi.logout,

    onSuccess: () => {
      // ไม่ใช้ clear() เพราะ AuthGuard ต้องเห็นค่า null ถึงจะซ่อนหน้าทันที
      queryClient.setQueryData(["auth", "me"], null)
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== "auth" })

      toast.success("ออกจากระบบเรียบร้อย")
      router.replace("/login")
    },
  })

  return (
    <SidebarBase collapsible="icon">
      <SidebarHeader>
        <div className="flex gap-2">
          <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-md" />
          <div className="grid flex-1 text-left text-sm">
            <span className="truncate font-semibold text-lg">ระบบจัดการออเดอร์</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {LAYOUT_OPTIONS.map((item, index) => (
          <SidebarGroup key={index}>
            {item.label && <SidebarGroupLabel>{item.label}</SidebarGroupLabel>}
            <SidebarGroupContent>
              <SidebarMenu>
                {item.menus.map((menu) => {
                  // เมนูกลุ่มไม่มี url จึงต้องกันกรณี undefined === undefined
                  const isParentActive =
                    !!activeUrl &&
                    (menu.url === activeUrl || menu.items?.some((m) => m.url === activeUrl))
                  const isOpen = openMenus[menu.id] === true

                  if (isIconMode && menu.items?.length) {
                    return (
                      <CollapsedSubMenu
                        key={menu.id}
                        menu={menu}
                        activeUrl={activeUrl}
                        isParentActive={!!isParentActive}
                      />
                    )
                  }

                  return (
                    <Collapsible
                      key={menu.id}
                      render={<SidebarMenuItem />}
                      className="group/collapsible"
                      open={isOpen}
                      onOpenChange={(open) => handleMenuOpenChange(menu.id, open)}
                    >
                      {menu.items?.length ? (
                        <>
                          <CollapsibleTrigger
                            render={
                              <SidebarMenuButton tooltip={menu.title} isActive={isParentActive} />
                            }
                          >
                            {menu.icon && <menu.icon strokeWidth={isParentActive ? 2.5 : 2} />}

                            <span>{menu.title}</span>

                            <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                          </CollapsibleTrigger>

                          <CollapsibleContent>
                            {menu.items.map((item) => {
                              const isActive = item.url === activeUrl

                              return (
                                <SidebarMenuSub
                                  key={item.id}
                                  className={`relative ${
                                    isActive ? "border-l border-primary" : ""
                                  }`}
                                >
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton
                                      render={<Link href={item.url} />}
                                      isActive={isActive}
                                      className={isActive ? "font-medium" : ""}
                                    >
                                      <item.icon strokeWidth={isActive ? 2.5 : 2} />

                                      <span>{item.title}</span>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                </SidebarMenuSub>
                              )
                            })}
                          </CollapsibleContent>
                        </>
                      ) : (
                        <SidebarMenuButton
                          render={<Link href={menu.url || "/"} />}
                          tooltip={menu.title}
                          isActive={isParentActive}
                        >
                          {menu.icon && <menu.icon strokeWidth={isParentActive ? 2.5 : 2} />}

                          <span>{menu.title}</span>
                        </SidebarMenuButton>
                      )}
                    </Collapsible>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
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
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarFallback className="rounded-lg">CN</AvatarFallback>
                </Avatar>

                <div className="grid flex-1 text-left text-sm">
                  <span className="truncate font-medium">{data?.user?.name ?? null}</span>
                  <span className="truncate">{data?.user?.email ?? null}</span>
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
                      <Avatar className="h-8 w-8 rounded-lg">
                        <AvatarFallback className="rounded-lg">CN</AvatarFallback>
                      </Avatar>

                      <div className="grid flex-1 text-left text-sm">
                        <span className="truncate font-medium">{data?.user?.name ?? null}</span>
                      </div>
                    </div>
                  </DropdownMenuLabel>

                  <DropdownMenuItem render={<Link href="/setting" />}>
                    <Settings />
                    Setting
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem onClick={() => handleLogout.mutate()}>
                    <LogOut />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </SidebarBase>
  )
}
