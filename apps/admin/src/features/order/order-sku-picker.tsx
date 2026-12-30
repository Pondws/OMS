"use client"

import { useState } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Plus } from "lucide-react"

import { ErrorState } from "@/components/shared/error-state"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { SearchInput } from "@/components/shared/search-input"
import { Thumbnail } from "@/components/shared/thumbnail"
import { Button } from "@/components/ui/button"
import { formatBaht } from "@/lib/format-money"

import { MAX_SEARCH_LENGTH } from "./order.const"
import { orderQueries } from "./order.queries"
import type { OrderType } from "./order.types"

const RESULT_LIMIT = 20

type Props = {
  onAdd: (sku: OrderType.SellableSku) => void
}

export function OrderSkuPicker({ onAdd }: Props) {
  const [search, setSearch] = useState("")
  const { data, isError, refetch } = useQuery({
    ...orderQueries.sellableSkus({ search: search || undefined, limit: RESULT_LIMIT }),
    placeholderData: keepPreviousData,
  })

  return (
    <div className="space-y-3">
      <SearchInput
        label="ค้นหาชื่อสินค้าหรือรหัส SKU"
        maxLength={MAX_SEARCH_LENGTH}
        value={search}
        onChange={setSearch}
      />

      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : !data ? (
        <FormSkeleton fields={3} />
      ) : (
        <>
          <p role="status" className="text-sm text-muted-foreground">
            {data.length === 0
              ? "ไม่พบสินค้าที่เปิดขาย"
              : data.length === RESULT_LIMIT
                ? `แสดง ${RESULT_LIMIT} รายการแรก พิมพ์เพื่อค้นหา`
                : `พบ ${data.length} รายการ`}
          </p>
          <ul className="max-h-80 divide-y overflow-y-auto rounded-md border">
            {data.map((sku) => {
              const name = [sku.productName, sku.variantLabel].filter(Boolean).join(" · ")
              const available = sku.stock - sku.reserved
              return (
                <li key={sku.id} className="flex items-center gap-3 px-3 py-2">
                  <Thumbnail url={sku.coverUrl} />
                  <div className="min-w-0 flex-1 text-sm wrap-anywhere">
                    <p className="font-medium">{name}</p>
                    <p className="font-mono text-xs text-muted-foreground">{sku.sku}</p>
                  </div>
                  <div className="shrink-0 text-right text-sm tabular-nums">
                    <p>{formatBaht(sku.price)}</p>
                    <p className={available > 0 ? "text-muted-foreground" : "text-warning"}>
                      {available > 0 ? `เหลือ ${available.toLocaleString()}` : "ไม่เหลือ"}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={`เพิ่ม ${name}`}
                    onClick={() => onAdd(sku)}
                  >
                    <Plus />
                  </Button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
