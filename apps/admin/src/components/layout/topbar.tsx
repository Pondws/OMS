"use client"

import { usePathname } from "next/navigation"
import { Fragment } from "react"
import { BellIcon, SearchIcon } from "lucide-react"

import { ListLink } from "@/components/shared/list-link"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useRememberListQuery } from "@/hooks/use-list-path"
import { getBreadcrumbs } from "@/lib/breadcrumbs"

export function Topbar() {
  const crumbs = getBreadcrumbs(usePathname())
  useRememberListQuery()

  return (
    <header className="@container sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-3">
      <SidebarTrigger />

      <Breadcrumb className="min-w-0 flex-1">
        <BreadcrumbList className="flex-nowrap">
          {crumbs.map((crumb) => (
            <Fragment key={crumb.name}>
              <BreadcrumbItem className="min-w-0">
                {crumb.path ? (
                  <BreadcrumbLink className="truncate" render={<ListLink href={crumb.path} />}>
                    {crumb.name}
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage className="truncate">{crumb.name}</BreadcrumbPage>
                )}
              </BreadcrumbItem>
              {crumb.path && <BreadcrumbSeparator />}
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex shrink-0 items-center gap-1">
        {/* เช็กความกว้างแถบด้วย เพราะ lg: ไม่เปลี่ยนตามขนาดตัวอักษรของหน้า */}
        <InputGroup className="hidden w-64 lg:@2xl:flex">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            disabled
            placeholder="ค้นหา"
            aria-label="ค้นหา (ยังไม่เปิดใช้งาน)"
            className="disabled:opacity-100"
          />
        </InputGroup>
        <Button
          variant="ghost"
          size="icon"
          disabled
          aria-label="ค้นหา (ยังไม่เปิดใช้งาน)"
          className="lg:@2xl:hidden"
        >
          <SearchIcon />
        </Button>
        <Button variant="ghost" size="icon" disabled aria-label="การแจ้งเตือน (ยังไม่เปิดใช้งาน)">
          <BellIcon />
        </Button>
      </div>
    </header>
  )
}
