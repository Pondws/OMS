"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { SideSheet, useSheetGuard } from "@/components/shared/side-sheet"
import { TextareaField } from "@/components/shared/textarea-field"
import { ViewOnlyNotice } from "@/components/shared/view-only-notice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useCan } from "@/hooks/use-me"
import { useSendOnce } from "@/hooks/use-send-once"
import { cleanDigits, cleanPhone } from "@/lib/clean-input"
import { handleError } from "@/lib/handle-error"

import { CUSTOMER } from "./customer.const"
import { useSaveAddress } from "./customer.queries"
import { ADDRESS_LENGTH, addressFormSchema, type AddressFormValues } from "./customer.schema"
import type { CustomerType } from "./customer.types"

const cleanPostalCode = cleanDigits(ADDRESS_LENGTH.postalCode)

type FormProps = {
  customer: CustomerType.Detail
  address?: CustomerType.Address
  save: ReturnType<typeof useSaveAddress>
  onDone: (address: CustomerType.Address) => void
}

function AddressForm({ customer, address, save, onDone }: FormProps) {
  const canEdit = useCan(CUSTOMER.feature, "edit")
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressFormSchema),
    defaultValues: {
      label: address?.label ?? "",
      // ส่วนใหญ่ลูกค้ารับเอง จึงเติมชื่อและเบอร์ให้ก่อน
      recipientName: address?.recipientName ?? customer.name,
      recipientPhone: address?.recipientPhone ?? customer.phone,
      address: address?.address ?? "",
      postalCode: address?.postalCode ?? "",
    },
  })

  useSheetGuard({ isDirty, isBusy: save.isPending })

  const send = useSendOnce(save.mutate)
  const onSubmit = handleSubmit((values) => {
    if (!canEdit) return
    send(
      { values, addressId: address?.id },
      {
        onSuccess: (saved) => {
          toast.success("บันทึกที่อยู่แล้ว")
          onDone(saved)
        },
        onError: (error) => toast.error(handleError(error)),
      },
    )
  })

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      {!canEdit && <ViewOnlyNotice hasUnsaved={isDirty} />}

      <Input
        {...register("label")}
        label="ชื่อที่อยู่ (ไม่บังคับ)"
        maxLength={ADDRESS_LENGTH.label}
        readOnly={!canEdit}
        placeholder="เช่น บ้าน ที่ทำงาน"
        error={!!errors.label}
        helperText={errors.label?.message}
      />
      <Input
        {...register("recipientName")}
        label="ชื่อผู้รับ"
        maxLength={ADDRESS_LENGTH.recipientName}
        required
        readOnly={!canEdit}
        autoComplete="off"
        error={!!errors.recipientName}
        helperText={errors.recipientName?.message}
      />
      <Input
        {...register("recipientPhone")}
        label="เบอร์โทรผู้รับ"
        type="tel"
        clean={cleanPhone}
        required
        readOnly={!canEdit}
        autoComplete="off"
        error={!!errors.recipientPhone}
        helperText={errors.recipientPhone?.message}
      />
      <TextareaField
        {...register("address")}
        label="ที่อยู่"
        maxLength={ADDRESS_LENGTH.address}
        rows={3}
        required
        readOnly={!canEdit}
        placeholder="บ้านเลขที่ ถนน แขวง เขต จังหวัด"
        error={errors.address?.message}
      />
      <Input
        {...register("postalCode")}
        label="รหัสไปรษณีย์ (ไม่บังคับ)"
        inputMode="numeric"
        clean={cleanPostalCode}
        readOnly={!canEdit}
        autoComplete="off"
        error={!!errors.postalCode}
        helperText={errors.postalCode?.message}
      />

      <Button type="submit" disabled={!canEdit || save.isPending || (!!address && !isDirty)}>
        {save.isPending ? "กำลังบันทึก..." : "บันทึกที่อยู่"}
      </Button>
    </form>
  )
}

type Props = {
  open: boolean
  customer: CustomerType.Detail
  address?: CustomerType.Address
  onClose: () => void
  /** ได้ที่อยู่ที่เพิ่งบันทึก เรียกหลัง onClose */
  onSaved?: (address: CustomerType.Address) => void
}

export function AddressFormSheet({ open, customer, address, onClose, onSaved }: Props) {
  const save = useSaveAddress(customer.id)

  return (
    <SideSheet open={open} onClose={onClose} title={address ? "แก้ไขที่อยู่" : "เพิ่มที่อยู่"}>
      <AddressForm
        customer={customer}
        address={address}
        save={save}
        onDone={(saved) => {
          onClose()
          onSaved?.(saved)
        }}
      />
    </SideSheet>
  )
}
