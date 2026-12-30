"use client"

import { useRef, useState } from "react"
import { EllipsisVertical, MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { CardBody } from "@/components/shared/card-body"
import { DeleteDialog } from "@/components/shared/delete-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { handleError } from "@/lib/handle-error"

import { AddressFormSheet } from "./address-form-sheet"
import { formatPhone } from "./customer.phone"
import { useDeleteAddress, useSetDefaultAddress } from "./customer.queries"
import type { CustomerType } from "./customer.types"

type MenuProps = {
  address: CustomerType.Address
  isPending: boolean
  onEdit: () => void
  onSetDefault: () => void
  /** `trigger` คือปุ่มที่ควรได้โฟกัสคืนเมื่อปิดกล่องยืนยัน */
  onDelete: (trigger: HTMLElement | null) => void
}

function AddressMenu({ address, isPending, onEdit, onSetDefault, onDelete }: MenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        ref={triggerRef}
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`เมนูของที่อยู่ ${address.label ?? address.recipientName}`}
          />
        }
      >
        <EllipsisVertical />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        <DropdownMenuItem onClick={onEdit}>
          <Pencil />
          แก้ไข
        </DropdownMenuItem>
        {!address.isDefault && (
          <DropdownMenuItem disabled={isPending} onClick={onSetDefault}>
            <Star />
            ตั้งเป็นที่อยู่หลัก
          </DropdownMenuItem>
        )}
        <DropdownMenuItem variant="destructive" onClick={() => onDelete(triggerRef.current)}>
          <Trash2 />
          ลบ
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type Props = {
  customer: CustomerType.Detail
  canEdit: boolean
}

export function CustomerAddresses({ customer, canEdit }: Props) {
  const setDefault = useSetDefaultAddress(customer.id)
  const remove = useDeleteAddress(customer.id)
  const addRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editing, setEditing] = useState<CustomerType.Address>()
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState<CustomerType.Address>()

  const openForm = (address?: CustomerType.Address) => {
    setEditing(address)
    setIsFormOpen(true)
  }

  const askDelete = (address: CustomerType.Address, trigger: HTMLElement | null) => {
    triggerRef.current = trigger
    remove.reset()
    setDeleting(address)
    setIsDeleteOpen(true)
  }

  return (
    <CardBody
      title="ที่อยู่"
      action={
        <Button ref={addRef} variant="outline" disabled={!canEdit} onClick={() => openForm()}>
          <Plus />
          เพิ่มที่อยู่
        </Button>
      }
    >
      {customer.addresses.length === 0 ? (
        <EmptyState icon={MapPin} title="ยังไม่มีที่อยู่" />
      ) : (
        <ul className="divide-y">
          {customer.addresses.map((address) => (
            <li key={address.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1 space-y-1 text-sm wrap-anywhere">
                <div className="flex flex-wrap items-center gap-2">
                  {address.label && <span className="font-semibold">{address.label}</span>}
                  {address.isDefault && (
                    <StatusBadge tone="info" icon={Star}>
                      ที่อยู่หลัก
                    </StatusBadge>
                  )}
                </div>
                <p>
                  {address.recipientName} · {formatPhone(address.recipientPhone)}
                </p>
                <p className="whitespace-pre-line">
                  {address.address} {address.postalCode}
                </p>
              </div>
              {canEdit && (
                <AddressMenu
                  address={address}
                  isPending={setDefault.isPending}
                  onEdit={() => openForm(address)}
                  onSetDefault={() =>
                    setDefault.mutate(address.id, {
                      onSuccess: () => toast.success("ตั้งเป็นที่อยู่หลักแล้ว"),
                      onError: (error) => toast.error(handleError(error)),
                    })
                  }
                  onDelete={(trigger) => askDelete(address, trigger)}
                />
              )}
            </li>
          ))}
        </ul>
      )}

      <AddressFormSheet
        open={isFormOpen}
        customer={customer}
        address={editing}
        onClose={() => setIsFormOpen(false)}
      />

      {deleting && (
        <DeleteDialog
          open={isDeleteOpen}
          title={`ลบที่อยู่ "${deleting.label ?? deleting.recipientName}" หรือไม่`}
          description="ลบแล้วกู้คืนไม่ได้ ออเดอร์เดิมยังใช้ที่อยู่ที่บันทึกไว้ในออเดอร์"
          error={remove.error ? handleError(remove.error) : undefined}
          isPending={remove.isPending}
          deleteText="ลบที่อยู่"
          deleteDisabled={!canEdit}
          onDelete={() =>
            remove.mutate(deleting.id, {
              onSuccess: () => {
                toast.success("ลบที่อยู่แล้ว")
                setIsDeleteOpen(false)
              },
            })
          }
          onClose={() => setIsDeleteOpen(false)}
          // ลบแล้วปุ่มเดิมหายไปพร้อมที่อยู่
          getReturnFocus={() =>
            triggerRef.current?.isConnected ? triggerRef.current : addRef.current
          }
        />
      )}
    </CardBody>
  )
}
