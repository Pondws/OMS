"use client"

import Link from "next/link"
import { ChevronRight } from "lucide-react"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"

import type { SidebarMenuGroupItem } from "./layout-options"

type Props = {
  menu: SidebarMenuGroupItem
  activeUrl: string | undefined
}

/** กลุ่มที่เหลือเมนูเดียว ไม่ต้องกดเปิดก่อน */
export function SingleMenuLink({ menu, activeUrl }: Props) {
  const [item] = menu.items
  const isActive = item.url === activeUrl

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={item.title}
        isActive={isActive}
        render={<Link href={item.url} aria-current={isActive ? "page" : undefined} />}
      >
        <menu.icon strokeWidth={isActive ? 2.5 : 2} />
        <span>{item.title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

export function CollapsedSubMenu({ menu, activeUrl }: Props) {
  const isParentActive = menu.items.some((item) => item.url === activeUrl)

  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger render={<SidebarMenuButton isActive={isParentActive} />}>
          <menu.icon strokeWidth={isParentActive ? 2.5 : 2} />
          <span>{menu.title}</span>
        </DropdownMenuTrigger>

        <DropdownMenuContent side="right" align="start" sideOffset={16} className="min-w-42">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{menu.title}</DropdownMenuLabel>
            {menu.items.map((item) => {
              const isActive = item.url === activeUrl
              return (
                <DropdownMenuItem
                  key={item.url}
                  render={<Link href={item.url} aria-current={isActive ? "page" : undefined} />}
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

export function ExpandedSubMenu({
  menu,
  activeUrl,
  open,
  onOpenChange,
}: Props & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const isParentActive = menu.items.some((item) => item.url === activeUrl)

  return (
    <Collapsible
      render={<SidebarMenuItem />}
      className="group/collapsible"
      open={open}
      onOpenChange={onOpenChange}
    >
      <CollapsibleTrigger
        render={<SidebarMenuButton tooltip={menu.title} isActive={isParentActive} />}
      >
        <menu.icon strokeWidth={isParentActive ? 2.5 : 2} />
        <span>{menu.title}</span>
        <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
      </CollapsibleTrigger>

      <CollapsibleContent>
        {menu.items.map((item) => {
          const isActive = item.url === activeUrl
          return (
            <SidebarMenuSub
              key={item.url}
              className={`relative ${isActive ? "border-l border-primary" : ""}`}
            >
              <SidebarMenuSubItem>
                <SidebarMenuSubButton
                  render={<Link href={item.url} aria-current={isActive ? "page" : undefined} />}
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
    </Collapsible>
  )
}
