"use client"

import { useState } from "react"
import { useQueryClient, type UseQueryResult } from "@tanstack/react-query"
import { UserPlus } from "lucide-react"

import { Autocomplete } from "@/components/shared/autocomplete"
import { ErrorState } from "@/components/shared/error-state"
import { FieldMessage } from "@/components/shared/field-message"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { Button } from "@/components/ui/button"
import {
  ADD_CUSTOMER_TEXT,
  CUSTOMER,
  CustomerFormSheet,
  customerQueries,
  formatPhone,
  getInitialFromSearch,
  MAX_SEARCH_LENGTH,
  type CustomerType,
} from "@/features/customer"
import { useCan } from "@/hooks/use-me"
import { isNotFoundError } from "@/lib/handle-error"

const MIN_SEARCH_LENGTH = 2
const RESULT_LIMIT = 8

type SearchProps = {
  onSelect: (id: string) => void
}

function CustomerSearch({ onSelect }: SearchProps) {
  const queryClient = useQueryClient()
  const canAdd = useCan(CUSTOMER.feature, "edit")
  const [text, setText] = useState("")
  const [isAdding, setIsAdding] = useState(false)
  const search = text.trim()

  const loadCustomers = async (text: string) => {
    const { data, meta } = await queryClient.fetchQuery({
      ...customerQueries.list({ search: text.trim(), page: 1, limit: RESULT_LIMIT }),
      // Autocomplete ลองใหม่ให้อยู่แล้ว
      retry: false,
    })
    return {
      options: data.map((customer) => ({
        value: customer.id,
        label: customer.name,
        description: formatPhone(customer.phone),
      })),
      note:
        meta.total > data.length
          ? `แสดง ${data.length} จาก ${meta.total.toLocaleString()} คน พิมพ์เพิ่มเพื่อให้แคบลง`
          : undefined,
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <div className="min-w-0 flex-1 basis-48">
        <Autocomplete
          clearOnSelect
          showRetry
          ariaLabel="ค้นหาชื่อ เบอร์โทร หรืออีเมล"
          placeholder="ค้นหาชื่อ เบอร์โทร หรืออีเมล"
          maxLength={MAX_SEARCH_LENGTH}
          minSearchLength={MIN_SEARCH_LENGTH}
          options={loadCustomers}
          emptyText={
            canAdd ? `ไม่พบ "${search}" กด${ADD_CUSTOMER_TEXT}เพื่อใช้คำที่ค้นได้เลย` : `ไม่พบ "${search}"`
          }
          onSearchChange={setText}
          onChange={({ value }) => onSelect(value)}
        />
      </div>
      <Button variant="outline" disabled={!canAdd} onClick={() => setIsAdding(true)}>
        <UserPlus />
        {ADD_CUSTOMER_TEXT}
      </Button>

      <CustomerFormSheet
        open={isAdding}
        initial={search ? getInitialFromSearch(search) : undefined}
        onClose={() => setIsAdding(false)}
        onSelect={({ id }) => onSelect(id)}
      />
    </div>
  )
}

type Props = {
  customerId: string
  customer: UseQueryResult<CustomerType.Detail>
  /** มีเมื่อออเดอร์เก็บชื่อที่ต่างจากชื่อตอนนี้ */
  savedNameText: string | null
  error?: string
  onSelect: (id: string) => void
}

export function OrderCustomerPicker({
  customerId,
  customer,
  savedNameText,
  error,
  onSelect,
}: Props) {
  const [isChanging, setIsChanging] = useState(false)
  const isMissing = isNotFoundError(customer.error)

  if (!customerId || isMissing || isChanging) {
    return (
      <div className="space-y-3">
        {isMissing && !isChanging && (
          <p className="text-sm">ไม่พบลูกค้าที่เลือกไว้ อาจถูกลบไปแล้ว กรุณาเลือกใหม่</p>
        )}
        <CustomerSearch
          onSelect={(id) => {
            setIsChanging(false)
            onSelect(id)
          }}
        />
        {isChanging && (
          <Button variant="link" className="px-0" onClick={() => setIsChanging(false)}>
            ไม่เปลี่ยนลูกค้า
          </Button>
        )}
        <FieldMessage message={error} />
      </div>
    )
  }

  if (!customer.data) {
    return (
      <div className="space-y-3">
        {customer.isError ? (
          <>
            <ErrorState
              title="โหลดข้อมูลลูกค้าไม่สำเร็จ"
              description="ต้องเห็นข้อมูลการแพ้อาหารก่อนบันทึกออเดอร์ กรุณาลองอีกครั้ง"
              onRetry={customer.refetch}
            />
            <div className="flex justify-center">
              <Button variant="link" onClick={() => setIsChanging(true)}>
                เปลี่ยนลูกค้า
              </Button>
            </div>
          </>
        ) : (
          <FormSkeleton />
        )}
        <FieldMessage message={error} />
      </div>
    )
  }

  const { name, phone, allergies } = customer.data
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-md border border-primary p-3 ring-1 ring-primary">
        <div className="min-w-0 flex-1 basis-40 text-sm wrap-anywhere">
          <p className="text-base font-semibold">{name}</p>
          {savedNameText && <p className="text-muted-foreground-strong">{savedNameText}</p>}
          <p className="tabular-nums">{formatPhone(phone)}</p>
          {!allergies && <p className="text-muted-foreground">ไม่มีข้อมูลการแพ้อาหาร</p>}
        </div>
        <Button variant="outline" onClick={() => setIsChanging(true)}>
          เปลี่ยนลูกค้า
        </Button>
      </div>
      <FieldMessage message={error} />
    </div>
  )
}
