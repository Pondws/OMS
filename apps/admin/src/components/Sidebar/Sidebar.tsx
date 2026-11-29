"use client"

import { useState } from 'react'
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

  Avatar,
  AvatarFallback,
  // AvatarImage,

  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,

  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "components"

import {
  ChevronRight,
  ChevronsUpDown,
  LogOut,
  Settings,
} from 'lucide-react'

import {
  useQueryClient,
  useMutation
} from '@tanstack/react-query'

import { LAYOUT_OPTIONS } from "consts"
import Link from "next/link"
import {
  useRouter,
  useSelectedLayoutSegment
} from 'next/navigation'
import { authApi } from 'apis'
import { toast } from 'sonner'
import { useMe } from 'hooks'

type MenuItem = (typeof LAYOUT_OPTIONS)[number]["menus"][number]

function CollapsedSubMenu({
  menu,
  segment,
  isParentActive,
}: {
  menu: MenuItem
  segment: string | null
  isParentActive: boolean
}) {
  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<SidebarMenuButton isActive={isParentActive} />}
        >
          {menu.icon && <menu.icon strokeWidth={isParentActive ? 2.5 : 2} />}
          <span>{menu.title}</span>
        </DropdownMenuTrigger>

        <DropdownMenuContent side="right" align="start" sideOffset={16} className="min-w-42">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{menu.title}</DropdownMenuLabel>
            {menu.items?.map((item) => {
              const isActive = item.id === segment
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

export function Sidebar() {
  const router = useRouter()
  const { isMobile, state } = useSidebar()
  const isIconMode = state === "collapsed" && !isMobile
  const { data } = useMe()
  const segment = useSelectedLayoutSegment()
  const queryClient = useQueryClient()
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>(() => {
    const parentId = findParentMenuId(segment)
    return parentId ? { [parentId]: true } : {}
  })

  function findParentMenuId(segment: string | null) {
    if (!segment) return undefined
    return LAYOUT_OPTIONS.flatMap((g) => g.menus).find(
      (m) => m.id === segment || m.items?.some((i) => i.id === segment)
    )?.id
  }


  const [prevSegment, setPrevSegment] = useState(segment)
  if (segment !== prevSegment) {
    setPrevSegment(segment)
    const parentId = findParentMenuId(segment)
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
      queryClient.setQueryData(
        ["auth", "me"],
        null
      )

      toast.success("ออกจากระบบเรียบร้อย")
      router.replace("/login")
    },
  })

  return (
    <SidebarBase collapsible="icon">
      <SidebarHeader>
        <div className="flex gap-2">
          <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-md">
            {/* <activeTeam.logo className="size-4" /> */}
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold text-lg">ระบบจัดการออเดอร์</span>
            {/* <span className="truncate text-xs">{activeTeam.plan}</span> */}
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {LAYOUT_OPTIONS.map((item, index) => (
          <SidebarGroup key={index}>
            {item.label && (
              <SidebarGroupLabel>
                {item.label}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {item.menus.map((menu) => {
                  const isParentActive =
                    menu.id === segment || menu.items?.some((m) => m.id === segment)
                  const isOpen = openMenus[menu.id] === true

                  if (isIconMode && menu.items?.length) {
                    return (
                      <CollapsedSubMenu
                        key={menu.id}
                        menu={menu}
                        segment={segment}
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
                              <SidebarMenuButton
                                tooltip={menu.title}
                                isActive={isParentActive}
                              />
                            }
                          >
                            {menu.icon && (
                              <menu.icon
                                strokeWidth={isParentActive ? 2.5 : 2}
                              />
                            )}

                            <span>{menu.title}</span>

                            <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                          </CollapsibleTrigger>

                          <CollapsibleContent>
                            {menu.items.map((item) => {
                              const isActive = item.id === segment

                              return (
                                <SidebarMenuSub
                                  key={item.id}
                                  className={`relative ${isActive
                                    ? "border-l border-primary"
                                    : ""
                                    }`}
                                >
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton
                                      render={
                                        <Link href={item.url} />
                                      }
                                      isActive={isActive}
                                      className={
                                        isActive
                                          ? "font-medium"
                                          : ""
                                      }
                                    >
                                      <item.icon
                                        strokeWidth={
                                          isActive ? 2.5 : 2
                                        }
                                      />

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
                          render={
                            <Link href={menu.url || "/"} />
                          }
                          tooltip={menu.title}
                          isActive={isParentActive}
                        >
                          {menu.icon && (
                            <menu.icon
                              strokeWidth={
                                isParentActive ? 2.5 : 2
                              }
                            />
                          )}

                          <span>{menu.title}</span>
                        </SidebarMenuButton>
                      )}
                    </Collapsible>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))
        }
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
                  <AvatarFallback className="rounded-lg">
                    CN
                  </AvatarFallback>
                </Avatar>

                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">
                    {data?.user?.name ?? null}
                  </span>
                  <span className="truncate">
                    {data?.user?.email ?? null}
                  </span>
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
                        <AvatarFallback className="rounded-lg">
                          CN
                        </AvatarFallback>
                      </Avatar>

                      <div className="grid flex-1 text-left text-sm leading-tight">
                        <span className="truncate font-medium">
                          {data?.user?.name ?? null}
                        </span>
                      </div>
                    </div>
                  </DropdownMenuLabel>

                  <DropdownMenuItem
                    render={<Link href="/setting" />}
                  >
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