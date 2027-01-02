"use client"

import { useRouter } from "next/navigation"
import { useId, useRef, useState, type ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { EllipsisVertical, Pencil, Phone, Trash2, UserX } from "lucide-react"

import { Header } from "@/components/layout/header"
import { AllergyAlert } from "@/components/shared/allergy-alert"
import { BackButton } from "@/components/shared/back-button"
import { CardBody } from "@/components/shared/card-body"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { ViewOnlyNotice } from "@/components/shared/view-only-notice"
import { ViewTabs } from "@/components/shared/view-tabs"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { useCan } from "@/hooks/use-me"
import { useTableQuery } from "@/hooks/use-table-query"
import { formatThaiDay } from "@/lib/day"
import { isNotFoundError } from "@/lib/handle-error"
import { MODULE_PAGES } from "@/lib/module-pages"
import { NO_DELETE_TEXT } from "@/lib/permissions"

import { CustomerAddresses } from "./customer-addresses"
import { CustomerFormSheet } from "./customer-form-sheet"
import { CUSTOMER } from "./customer.const"
import { formatPhone } from "./customer.phone"
import { customerQueries, useDeleteCustomer } from "./customer.queries"
import type { CustomerType } from "./customer.types"
import { DeleteCustomerDialog } from "./delete-customer-dialog"

const backLink = <BackButton href={CUSTOMER.path.list} />

const TABS = [
  { value: "info", label: "ข้อมูลลูกค้า" },
  { value: "orders", label: "ประวัติออเดอร์" },
] as const

type Props = {
  id: string
  /** ประวัติออเดอร์ รับจากหน้า เพราะโมดูลออเดอร์ import โมดูลนี้อยู่ จะวนกัน */
  orders: ReactNode
}

export function CustomerDetail({ id, orders }: Props) {
  const { data, isFetching, error, refetch } = useQuery(customerQueries.detail(id))

  // ตรวจก่อน data เพราะลูกค้าที่ถูกลบไปแล้วอาจยังอยู่ใน cache
  if (isNotFoundError(error)) {
    return (
      <EmptyState
        icon={UserX}
        title="ไม่พบลูกค้าคนนี้"
        description="ลูกค้าคนนี้อาจถูกลบไปแล้ว"
        action={backLink}
      />
    )
  }
  if (data) return <CustomerContent customer={data} orders={orders} />

  return (
    <div className="p-4">
      <Header title="ข้อมูลลูกค้า" actionButton={backLink} />
      <CardBody>
        {isFetching ? <FormSkeleton fields={3} /> : <ErrorState onRetry={refetch} />}
      </CardBody>
    </div>
  )
}

function CustomerContent({
  customer,
  orders,
}: Pick<Props, "orders"> & { customer: CustomerType.Detail }) {
  const router = useRouter()
  const canEdit = useCan(CUSTOMER.feature, "edit")
  const canDelete = useCan(CUSTOMER.feature, "manage")
  const canViewOrders = useCan(MODULE_PAGES.order.feature, "view")
  // อยู่ใน URL เพื่อให้ย้อนกลับจากออเดอร์แล้วยังอยู่แท็บเดิม
  const { queryValues, updateQuery } = useTableQuery()
  const remove = useDeleteCustomer()
  const menuRef = useRef<HTMLButtonElement>(null)
  const reasonId = useId()
  const [isEditing, setIsEditing] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const tab = queryValues.tab === "orders" ? "orders" : "info"

  const info = (
    <div className="@container">
      {/* เช็กพื้นที่จริงด้วย เพราะ lg: ไม่เปลี่ยนตามขนาดตัวอักษรของหน้า */}
      <div className="grid grid-cols-1 items-start gap-4 lg:@2xl:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <CardBody title="ข้อมูลติดต่อ">
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted-foreground">เบอร์โทร</dt>
              <dd className="tabular-nums">{formatPhone(customer.phone)}</dd>
              <dt className="text-muted-foreground">อีเมล</dt>
              <dd className="min-w-0 wrap-anywhere">{customer.email ?? "–"}</dd>
              <dt className="text-muted-foreground">เป็นลูกค้าตั้งแต่</dt>
              <dd>{formatThaiDay(customer.createdAt)}</dd>
            </dl>
          </CardBody>
          <CardBody title="โน้ตภายใน" description="เห็นเฉพาะพนักงาน ลูกค้าไม่เห็น">
            <p className="text-sm wrap-anywhere whitespace-pre-line">
              {customer.note ?? "ยังไม่มีโน้ต"}
            </p>
          </CardBody>
        </div>
        <CustomerAddresses customer={customer} canEdit={canEdit} />
      </div>
    </div>
  )

  return (
    <div className="p-4">
      <Header
        title={customer.name}
        actionButton={
          <>
            {backLink}
            <a href={`tel:${customer.phone}`} className={buttonVariants({ variant: "outline" })}>
              <Phone />
              โทร
            </a>
            <Button disabled={!canEdit} onClick={() => setIsEditing(true)}>
              <Pencil />
              แก้ไข
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger
                ref={menuRef}
                render={
                  <Button variant="outline" size="icon" aria-label={`เมนูของ ${customer.name}`} />
                }
              >
                <EllipsisVertical />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto">
                {!canDelete && (
                  <p id={reasonId} className="px-1.5 py-1 text-xs text-muted-foreground">
                    {NO_DELETE_TEXT}
                  </p>
                )}
                <DropdownMenuItem
                  variant="destructive"
                  disabled={!canDelete}
                  aria-describedby={canDelete ? undefined : reasonId}
                  onClick={() => {
                    remove.reset()
                    setIsDeleteOpen(true)
                  }}
                >
                  <Trash2 />
                  {CUSTOMER.text("delete")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      {!canEdit && <ViewOnlyNotice hasUnsaved={false} />}

      <div className="space-y-4">
        {customer.allergies && (
          <AllergyAlert>
            <p className="whitespace-pre-line">{customer.allergies}</p>
          </AllergyAlert>
        )}

        {canViewOrders ? (
          <Tabs
            value={tab}
            onValueChange={(next) => updateQuery({ tab: next === "orders" ? next : undefined })}
            className="gap-4"
          >
            <ViewTabs views={TABS} />
            <TabsContent value="info">{info}</TabsContent>
            <TabsContent value="orders">{orders}</TabsContent>
          </Tabs>
        ) : (
          info
        )}
      </div>

      <CustomerFormSheet
        open={isEditing}
        customer={customer}
        onClose={() => setIsEditing(false)}
        onSelect={({ id }) => {
          if (id !== customer.id) router.push(CUSTOMER.path.edit(id))
        }}
      />

      <DeleteCustomerDialog
        customer={customer}
        canDelete={canDelete}
        remove={remove}
        open={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        getReturnFocus={() => menuRef.current}
      />
    </div>
  )
}
