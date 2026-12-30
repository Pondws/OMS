"use client"

import { usePathname } from "next/navigation"
import { useState } from "react"

import {
  SidebarBase,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  useSidebar,
} from "@/components/ui/sidebar"
import { useMe } from "@/hooks/use-me"
import { findActiveUrl } from "@/lib/find-active-url"

import { getVisibleMenus, MENU_URLS, SIDEBAR_MENUS } from "./layout-options"
import { CollapsedSubMenu, ExpandedSubMenu, SingleMenuLink } from "./sidebar-nav-menu"
import { UserMenu } from "./user-menu"

const findParentMenuId = (url: string | undefined) =>
  SIDEBAR_MENUS.find((menu) => menu.items.some((item) => item.url === url))?.id

export function AppSidebar() {
  const { isMobile, state } = useSidebar()
  const isIconMode = state === "collapsed" && !isMobile
  const menus = getVisibleMenus(useMe().data?.permissions)
  const activeUrl = findActiveUrl(MENU_URLS, usePathname())
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>(() => {
    const parentId = findParentMenuId(activeUrl)
    return parentId ? { [parentId]: true } : {}
  })

  const [prevActiveUrl, setPrevActiveUrl] = useState(activeUrl)
  if (activeUrl !== prevActiveUrl) {
    setPrevActiveUrl(activeUrl)
    const parentId = findParentMenuId(activeUrl)
    if (parentId) setOpenMenus((prev) => ({ ...prev, [parentId]: true }))
  }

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
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menus.map((menu) =>
                menu.items.length === 1 ? (
                  <SingleMenuLink key={menu.id} menu={menu} activeUrl={activeUrl} />
                ) : isIconMode ? (
                  <CollapsedSubMenu key={menu.id} menu={menu} activeUrl={activeUrl} />
                ) : (
                  <ExpandedSubMenu
                    key={menu.id}
                    menu={menu}
                    activeUrl={activeUrl}
                    open={openMenus[menu.id] === true}
                    onOpenChange={(open) => setOpenMenus((prev) => ({ ...prev, [menu.id]: open }))}
                  />
                ),
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <UserMenu />
      </SidebarFooter>
    </SidebarBase>
  )
}
