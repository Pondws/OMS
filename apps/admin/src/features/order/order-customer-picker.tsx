"use client"

import { useState } from "react"
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query"
import { UserPlus } from "lucide-react"

import { ErrorState } from "@/components/shared/error-state"
import { FieldMessage } from "@/components/shared/field-message"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { SearchInput } from "@/components/shared/search-input"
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
  const canAdd = useCan(CUSTOMER.feature, "edit")
  const [search, setSearch] = useState("")
  const [isAdding, setIsAdding] = useState(false)
  const isSearching = search.length >= MIN_SEARCH_LENGTH
  const { data, isError, refetch } = useQuery({
    ...customerQueries.list({ search, page: 1, limit: RESULT_LIMIT }),
    enabled: isSearching,
    placeholderData: keepPreviousData,
  })

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <SearchInput
          className="flex-1"
          label="ค้นหาชื่อ เบอร์โทร หรืออีเมล"
          maxLength={MAX_SEARCH_LENGTH}
          value={search}
          onChange={setSearch}
        />
        <Button variant="outline" disabled={!canAdd} onClick={() => setIsAdding(true)}>
          <UserPlus />
          {ADD_CUSTOMER_TEXT}
        </Button>
      </div>

      {isSearching && isError && <ErrorState onRetry={refetch} />}
      {isSearching && !isError && data && (
        <>
          <p role="status" className="text-sm text-muted-foreground">
            {data.data.length === 0
              ? `ไม่พบ "${search}" กด${ADD_CUSTOMER_TEXT}เพื่อใช้คำที่ค้นได้เลย`
              : data.meta.total > data.data.length
                ? `แสดง ${data.data.length} จาก ${data.meta.total.toLocaleString()} คน พิมพ์เพิ่มเพื่อให้แคบลง`
                : `พบ ${data.meta.total.toLocaleString()} คน`}
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {data.data.map((customer) => (
              <li key={customer.id}>
                <button
                  type="button"
                  onClick={() => onSelect(customer.id)}
                  className="w-full cursor-pointer rounded-md border px-3 py-2 text-left text-sm wrap-anywhere hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="block font-medium">{customer.name}</span>
                  <span className="text-muted-foreground-strong tabular-nums">
                    {formatPhone(customer.phone)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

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
      <div className="flex items-start justify-between gap-4 rounded-md border border-primary p-3 ring-1 ring-primary">
        <div className="min-w-0 text-sm wrap-anywhere">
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
