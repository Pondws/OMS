"use client"

import { useQueryClient } from "@tanstack/react-query"

import { Autocomplete } from "@/components/shared/autocomplete"
import { Thumbnail } from "@/components/shared/thumbnail"
import { formatBaht } from "@/lib/format-money"

import { MAX_SEARCH_LENGTH } from "./order.const"
import { orderQueries } from "./order.queries"
import type { OrderType } from "./order.types"

const RESULT_LIMIT = 20

const getSkuName = ({ productName, variantLabel }: OrderType.SellableSku) =>
  [productName, variantLabel].filter(Boolean).join(" · ")

export function SkuOption({ sku }: { sku: OrderType.SellableSku }) {
  const available = sku.stock - sku.reserved

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <Thumbnail url={sku.coverUrl} />
      <div className="min-w-0 flex-1 wrap-anywhere">
        <p className="font-medium">{getSkuName(sku)}</p>
        <p className="font-mono text-xs text-muted-foreground">{sku.sku}</p>
      </div>
      <div className="shrink-0 text-right tabular-nums">
        <p>{formatBaht(sku.price)}</p>
        {available > 0 ? (
          <p className="text-muted-foreground">เหลือ {available.toLocaleString()}</p>
        ) : (
          // แถวที่ชี้อยู่เปลี่ยนสีตัวอักษรข้างในทั้งหมด แต่สีเตือนต้องยังเห็น
          <p className="text-warning!">ไม่เหลือ</p>
        )}
      </div>
    </div>
  )
}

type Props = {
  onAdd: (sku: OrderType.SellableSku) => void
}

export function OrderSkuPicker({ onAdd }: Props) {
  const queryClient = useQueryClient()

  const loadSkus = async (text: string) => {
    const skus = await queryClient.fetchQuery({
      ...orderQueries.sellableSkus({ search: text.trim() || undefined, limit: RESULT_LIMIT }),
      // Autocomplete ลองใหม่ให้อยู่แล้ว
      retry: false,
    })
    return {
      options: skus.map((sku) => ({ value: sku.id, label: getSkuName(sku), data: sku })),
      note: skus.length === RESULT_LIMIT ? `แสดง ${RESULT_LIMIT} รายการแรก พิมพ์เพื่อค้นหา` : undefined,
    }
  }

  return (
    <Autocomplete
      clearOnSelect
      showRetry
      ariaLabel="ค้นหาชื่อสินค้าหรือรหัส SKU"
      placeholder="ค้นหาชื่อสินค้าหรือรหัส SKU"
      emptyText="ไม่พบสินค้าที่เปิดขาย"
      maxLength={MAX_SEARCH_LENGTH}
      options={loadSkus}
      renderOption={({ data }) => data && <SkuOption sku={data} />}
      onChange={({ data }) => {
        if (data) onAdd(data)
      }}
    />
  )
}
