"use client"

import { useState } from "react"
import { Plus } from "lucide-react"

import { ChoiceGroup } from "@/components/shared/choice-group"
import { Button } from "@/components/ui/button"
import { AddressFormSheet, CUSTOMER, formatPhone, type CustomerType } from "@/features/customer"
import { useCan } from "@/hooks/use-me"

import { getAddressOptions } from "./order-form.values"

type Props = {
  customer: CustomerType.Detail
  chosen: CustomerType.Address | null
  /** ที่อยู่เดิมของออเดอร์ที่กำลังแก้ */
  saved?: CustomerType.Address | null
  error?: string
  onSelect: (address: CustomerType.Address) => void
}

const getTitle = ({ label, isDefault }: CustomerType.Address) =>
  [label ?? (isDefault ? null : "ที่อยู่"), isDefault && "ที่อยู่หลัก"].filter(Boolean).join(" · ")

export function OrderAddressPicker({ customer, chosen, saved, error, onSelect }: Props) {
  const canAdd = useCan(CUSTOMER.feature, "edit")
  const [isAdding, setIsAdding] = useState(false)
  const addresses = getAddressOptions(customer.addresses, chosen, saved)

  return (
    <div className="@container space-y-3">
      <ChoiceGroup
        legend="ที่อยู่จัดส่ง"
        className="grid grid-cols-1 sm:@sm:grid-cols-2"
        choices={addresses.map((address) => ({
          value: address.id,
          label: getTitle(address),
          hint: (
            <>
              <span className="block">
                {address.recipientName} · {formatPhone(address.recipientPhone)}
              </span>
              <span className="block whitespace-pre-line">
                {address.address} {address.postalCode}
              </span>
            </>
          ),
        }))}
        value={chosen?.id ?? ""}
        error={error}
        onChange={(id) => {
          const address = addresses.find((item) => item.id === id)
          if (address) onSelect(address)
        }}
      />
      {addresses.length === 0 && <p className="text-sm text-muted-foreground">ลูกค้าคนนี้ยังไม่มีที่อยู่</p>}
      <Button variant="outline" disabled={!canAdd} onClick={() => setIsAdding(true)}>
        <Plus />
        เพิ่มที่อยู่
      </Button>

      <AddressFormSheet
        open={isAdding}
        customer={customer}
        onClose={() => setIsAdding(false)}
        onSaved={onSelect}
      />
    </div>
  )
}
