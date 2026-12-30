"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useId, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import {
  ArrowLeft,
  EllipsisVertical,
  Pencil,
  Phone,
  Trash2,
  TriangleAlert,
  UserX,
} from "lucide-react"
import { toast } from "sonner"

import { Header } from "@/components/layout/header"
import { CardBody } from "@/components/shared/card-body"
import { DeleteDialog } from "@/components/shared/delete-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { ViewOnlyNotice } from "@/components/shared/view-only-notice"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useCan } from "@/hooks/use-me"
import { formatThaiDay } from "@/lib/day"
import { handleError } from "@/lib/handle-error"
import { NO_DELETE_TEXT } from "@/lib/permissions"

import { CustomerAddresses } from "./customer-addresses"
import { CustomerFormSheet } from "./customer-form-sheet"
import { CUSTOMER } from "./customer.const"
import { formatPhone } from "./customer.phone"
import { customerQueries, useDeleteCustomer } from "./customer.queries"
import type { CustomerType } from "./customer.types"

// id ใน URL แก้เองได้ ถ้าไม่ใช่ uuid API จะตอบ 400
const isNotFound = (error: unknown) =>
  isAxiosError(error) && [400, 404].includes(error.response?.status ?? 0)

const backLink = (
  <Link href={CUSTOMER.path.list} className={buttonVariants({ variant: "outline" })}>
    <ArrowLeft />
    กลับ
  </Link>
)

export function CustomerDetail({ id }: { id: string }) {
  const { data, isFetching, error, refetch } = useQuery(customerQueries.detail(id))

  // ตรวจก่อน data เพราะลูกค้าที่ถูกลบไปแล้วอาจยังอยู่ใน cache
  if (isNotFound(error)) {
    return (
      <EmptyState
        icon={UserX}
        title="ไม่พบลูกค้าคนนี้"
        description="ลูกค้าคนนี้อาจถูกลบไปแล้ว"
        action={backLink}
      />
    )
  }
  if (data) return <CustomerContent customer={data} />

  return (
    <div className="p-4">
      <Header title="ข้อมูลลูกค้า" actionButton={backLink} />
      <CardBody>
        {isFetching ? <FormSkeleton fields={3} /> : <ErrorState onRetry={refetch} />}
      </CardBody>
    </div>
  )
}

function CustomerContent({ customer }: { customer: CustomerType.Detail }) {
  const router = useRouter()
  const canEdit = useCan(CUSTOMER.feature, "edit")
  const canDelete = useCan(CUSTOMER.feature, "manage")
  const remove = useDeleteCustomer()
  const menuRef = useRef<HTMLButtonElement>(null)
  const reasonId = useId()
  const [isEditing, setIsEditing] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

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
          <section
            aria-label="แพ้อาหาร"
            className="flex items-start gap-3 rounded-md border border-destructive bg-destructive-soft p-4"
          >
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
            <div className="min-w-0 wrap-anywhere">
              <p className="font-semibold text-destructive">แพ้อาหาร</p>
              <p className="whitespace-pre-line">{customer.allergies}</p>
            </div>
          </section>
        )}

        <div className="grid items-start gap-4 lg:grid-cols-2">
          <div className="space-y-4">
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

      <CustomerFormSheet
        open={isEditing}
        customer={customer}
        onClose={() => setIsEditing(false)}
        onSelect={({ id }) => {
          if (id !== customer.id) router.push(CUSTOMER.path.edit(id))
        }}
      />

      <DeleteDialog
        open={isDeleteOpen}
        title={`ลบลูกค้า "${customer.name}" หรือไม่`}
        description="ชื่อ เบอร์ อีเมล ที่อยู่ การแพ้อาหาร และโน้ตจะถูกล้างทั้งในข้อมูลลูกค้าและออเดอร์เก่า กู้คืนไม่ได้ ส่วนยอดออเดอร์ สลิปโอนเงิน รายละเอียดสินค้า รูปตัวอย่างเค้ก และเหตุผลที่บันทึกไว้ยังเก็บเป็นหลักฐาน"
        error={remove.error ? handleError(remove.error) : canDelete ? undefined : NO_DELETE_TEXT}
        isPending={remove.isPending}
        deleteText={CUSTOMER.text("delete")}
        deleteDisabled={!canDelete}
        onDelete={() =>
          remove.mutate(customer.id, {
            onSuccess: () => {
              toast.success("ลบลูกค้าแล้ว")
              router.replace(CUSTOMER.path.list)
            },
          })
        }
        onClose={() => setIsDeleteOpen(false)}
        getReturnFocus={() => menuRef.current}
      />
    </div>
  )
}
