"use client"

import { useQueryClient } from "@tanstack/react-query"

import { Autocomplete } from "@/components/shared/autocomplete"
import { orderQueries, SkuOption, type OrderType } from "@/features/order"

import { MAX_SEARCH_LENGTH } from "./product-set.const"
import { getItemName } from "./product-set.display"

const RESULT_LIMIT = 20

type Props = {
  label: string
  /** SKU ที่อยู่ในกลุ่มนี้แล้ว เลือกซ้ำไม่ได้ */
  usedIds: string[]
  onPick: (sku: OrderType.SellableSku) => void
}

/** ค้นหาจากสินค้าที่ขายอยู่ เพราะเพิ่ม SKU ที่ปิดขายลงเซ็ตไม่ได้ */
export function SetSkuPicker({ label, usedIds, onPick }: Props) {
  const queryClient = useQueryClient()

  const loadSkus = async (text: string) => {
    const skus = await queryClient.fetchQuery({
      ...orderQueries.sellableSkus({ search: text.trim() || undefined, limit: RESULT_LIMIT }),
      // Autocomplete ลองใหม่ให้อยู่แล้ว
      retry: false,
    })
    return {
      options: skus.map((sku) => ({
        value: sku.id,
        label: getItemName(sku),
        data: sku,
      })),
      note: skus.length === RESULT_LIMIT ? `แสดง ${RESULT_LIMIT} รายการแรก พิมพ์เพื่อค้นหา` : undefined,
    }
  }

  return (
    <Autocomplete
      clearOnSelect
      showRetry
      ariaLabel={label}
      placeholder="ค้นหาชื่อสินค้าหรือรหัส SKU เพื่อเพิ่ม"
      emptyText="ไม่พบสินค้าที่เปิดขาย หรือเพิ่มไว้แล้ว"
      maxLength={MAX_SEARCH_LENGTH}
      options={loadSkus}
      exclude={usedIds}
      renderOption={({ data }) => data && <SkuOption sku={data} />}
      onChange={({ data }) => {
        if (data) onPick(data)
      }}
    />
  )
}
