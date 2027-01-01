"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { ConflictNotice } from "@/components/shared/conflict-notice"
import { SideSheet, useSheetGuard } from "@/components/shared/side-sheet"
import { TextareaField } from "@/components/shared/textarea-field"
import { ViewOnlyNotice } from "@/components/shared/view-only-notice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useDebounce } from "@/hooks/use-debounce"
import { useCan } from "@/hooks/use-me"
import { useSendOnce } from "@/hooks/use-send-once"
import { cleanPhone } from "@/lib/clean-input"
import { getFieldError, handleError } from "@/lib/handle-error"

import { getPhoneOwner, isStaleError } from "./customer.conflict"
import { ADD_CUSTOMER_TEXT, CUSTOMER } from "./customer.const"
import { isPhone, stripPhone } from "./customer.phone"
import { customerQueries, useSaveCustomer } from "./customer.queries"
import { CUSTOMER_LENGTH, customerFormSchema, type CustomerFormValues } from "./customer.schema"
import type { CustomerType } from "./customer.types"

const toFormValues = (customer: CustomerType.Detail): CustomerFormValues => ({
  name: customer.name,
  phone: customer.phone,
  email: customer.email ?? "",
  allergies: customer.allergies ?? "",
  note: customer.note ?? "",
})

type FormProps = {
  customer?: CustomerType.Detail
  initial?: CustomerType.Initial
  save: ReturnType<typeof useSaveCustomer>
  onDone: (customer: CustomerType.Detail) => void
}

function CustomerForm({ customer, initial, save, onDone }: FormProps) {
  const queryClient = useQueryClient()
  const canEdit = useCan(CUSTOMER.feature, "edit")
  // ไม่ใช้ customer ตรง ๆ เพราะหน้าโหลดใหม่ได้ระหว่างกรอก แล้วจะบันทึกทับของคนอื่นโดยไม่รู้ตัว
  const [loaded, setLoaded] = useState(customer)
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: loaded
      ? toFormValues(loaded)
      : { name: "", phone: "", email: "", allergies: "", note: "", ...initial },
  })

  useSheetGuard({ isDirty, isBusy: save.isPending })

  const phone = stripPhone(useWatch({ control, name: "phone" }))
  const searchedPhone = useDebounce(phone)
  const lookup = useQuery({
    ...customerQueries.byPhone(searchedPhone),
    enabled: isPhone(searchedPhone) && searchedPhone !== loaded?.phone,
  })
  const foundOwner =
    lookup.data?.phone === phone && lookup.data.id !== loaded?.id ? lookup.data : undefined
  const phoneOwner = foundOwner ?? getPhoneOwner(save.error)

  const choose = useMutation({
    mutationFn: (id: string) => queryClient.fetchQuery(customerQueries.detail(id)),
    onSuccess: onDone,
    onError: (error) => toast.error(handleError(error)),
  })
  const reload = useMutation({
    mutationFn: (id: string) => queryClient.fetchQuery(customerQueries.detail(id)),
    onSuccess: (latest) => {
      setLoaded(latest)
      reset(toFormValues(latest))
      save.reset()
    },
    onError: (error) => toast.error(handleError(error)),
  })

  const send = useSendOnce(save.mutate)
  const onSubmit = handleSubmit((values) => {
    if (!canEdit) return
    send(
      { values, customer: loaded },
      {
        onSuccess: (saved) => {
          toast.success(`บันทึกลูกค้า "${saved.name}" แล้ว`)
          onDone(saved)
        },
        onError: (error) => {
          const message = getFieldError(error, "phone")
          if (message) setError("phone", { message }, { shouldFocus: true })
          else if (!loaded || !isStaleError(error)) toast.error(handleError(error))
        },
      },
    )
  })

  return (
    <form
      // แผงนี้เปิดจากในฟอร์มอื่นได้ และ event ของ React ส่งต่อไปถึงฟอร์มนั้นแม้จะแสดงนอกหน้า
      onSubmit={(event) => {
        event.stopPropagation()
        void onSubmit(event)
      }}
      className="flex flex-col gap-4"
      noValidate
    >
      {!canEdit && <ViewOnlyNotice hasUnsaved={isDirty} />}
      {loaded && isStaleError(save.error) && (
        <ConflictNotice
          message={handleError(save.error)}
          isLoading={reload.isPending}
          onReload={() => reload.mutate(loaded.id)}
        />
      )}

      <Input
        {...register("name")}
        label="ชื่อ"
        maxLength={CUSTOMER_LENGTH.name}
        required
        readOnly={!canEdit}
        autoComplete="off"
        error={!!errors.name}
        helperText={errors.name?.message}
      />

      <div className="flex flex-col gap-2">
        <Input
          {...register("phone", {
            onChange: () => {
              if (getPhoneOwner(save.error)) save.reset()
            },
          })}
          label="เบอร์โทร"
          type="tel"
          clean={cleanPhone}
          required
          readOnly={!canEdit}
          autoComplete="off"
          placeholder="เช่น 081-234-5678"
          error={!!errors.phone}
          helperText={errors.phone?.message}
        />
        <div role="status">
          {phoneOwner && (
            <div className="flex items-center justify-between gap-3 rounded-md border bg-muted p-3">
              <p className="min-w-0 wrap-anywhere">
                เบอร์นี้เป็นของ &quot;{phoneOwner.name}&quot; อยู่แล้ว
              </p>
              <Button
                type="button"
                variant="outline"
                disabled={choose.isPending || save.isPending}
                onClick={() => choose.mutate(phoneOwner.id)}
              >
                {loaded ? "เปิดคนนี้" : "ใช้คนนี้"}
              </Button>
            </div>
          )}
        </div>
      </div>

      <Input
        {...register("email")}
        label="อีเมล (ไม่บังคับ)"
        type="email"
        maxLength={CUSTOMER_LENGTH.email}
        readOnly={!canEdit}
        autoComplete="off"
        error={!!errors.email}
        helperText={errors.email?.message}
      />

      <TextareaField
        {...register("allergies")}
        label="แพ้อาหาร (ไม่บังคับ)"
        maxLength={CUSTOMER_LENGTH.allergies}
        rows={2}
        readOnly={!canEdit}
        placeholder="เช่น ถั่วลิสง นมวัว"
        error={errors.allergies?.message}
      />
      <TextareaField
        {...register("note")}
        label="โน้ตภายใน (ไม่บังคับ)"
        maxLength={CUSTOMER_LENGTH.note}
        rows={3}
        readOnly={!canEdit}
        placeholder="ลูกค้าไม่เห็นข้อความนี้"
        error={errors.note?.message}
      />

      <Button type="submit" disabled={!canEdit || save.isPending || (!!loaded && !isDirty)}>
        {save.isPending ? "กำลังบันทึก..." : "บันทึก"}
      </Button>
    </form>
  )
}

type Props = {
  open: boolean
  customer?: CustomerType.Detail
  /** เติมให้ก่อนในฟอร์มเพิ่ม ใช้ค่าตอนเปิดแผง */
  initial?: CustomerType.Initial
  onClose: () => void
  /** ได้ลูกค้าที่เพิ่งบันทึก หรือคนเดิมที่ใช้เบอร์นี้เมื่อกด "ใช้คนนี้" เรียกหลัง onClose */
  onSelect: (customer: CustomerType.Detail) => void
}

export function CustomerFormSheet({ open, customer, initial, onClose, onSelect }: Props) {
  const save = useSaveCustomer()

  const close = () => {
    save.reset()
    onClose()
  }

  return (
    <SideSheet
      open={open}
      onClose={close}
      title={customer ? CUSTOMER.text("update") : ADD_CUSTOMER_TEXT}
    >
      <CustomerForm
        customer={customer}
        initial={initial}
        save={save}
        onDone={(selected) => {
          close()
          onSelect(selected)
        }}
      />
    </SideSheet>
  )
}
