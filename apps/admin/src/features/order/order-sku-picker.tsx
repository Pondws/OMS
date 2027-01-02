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

const getGroupText = ({ name, pickCount, isFixed, options }: OrderType.SetGroup) =>
  isFixed
    ? `${options[0]?.productName} ${pickCount.toLocaleString()} ชิ้น`
    : `${name} ${pickCount.toLocaleString()} ชิ้น`

function SetOption({ set }: { set: OrderType.SellableSet }) {
  const isPriceFrom = set.groups.some(
    ({ isFixed, options }) => !isFixed && options.some(({ extraPrice }) => Number(extraPrice) > 0),
  )

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <Thumbnail url={set.coverUrl} />
      <div className="min-w-0 flex-1 wrap-anywhere">
        <p className="font-medium">
          {set.name}{" "}
          <span className="rounded-sm bg-info-soft px-1.5 py-0.5 text-xs text-info!">เซ็ต</span>
        </p>
        <p className="text-xs text-muted-foreground">{set.groups.map(getGroupText).join(" · ")}</p>
      </div>
      <div className="shrink-0 text-right tabular-nums">
        <p>
          {isPriceFrom && "เริ่มต้น "}
          {formatBaht(set.price)}
        </p>
        {set.available > 0 ? (
          <p className="text-muted-foreground">ได้ไม่เกิน {set.available.toLocaleString()} เซ็ต</p>
        ) : (
          <p className="text-warning!">ของไม่พอ</p>
        )}
      </div>
    </div>
  )
}

type Found =
  { type: "SKU"; sku: OrderType.SellableSku } | { type: "SET"; set: OrderType.SellableSet }

type Props = {
  onAddSku: (sku: OrderType.SellableSku) => void
  onAddSet: (set: OrderType.SellableSet) => void
}

export function OrderSkuPicker({ onAddSku, onAddSet }: Props) {
  const queryClient = useQueryClient()

  const loadOptions = async (text: string) => {
    const params = { search: text.trim() || undefined, limit: RESULT_LIMIT }
    // Autocomplete ลองใหม่ให้อยู่แล้ว
    const [skus, sets] = await Promise.all([
      queryClient.fetchQuery({ ...orderQueries.sellableSkus(params), retry: false }),
      queryClient.fetchQuery({ ...orderQueries.sellableSets(params), retry: false }),
    ])
    const isFull = skus.length === RESULT_LIMIT || sets.length === RESULT_LIMIT
    return {
      options: [
        ...skus.map((sku) => ({
          value: sku.id,
          label: getSkuName(sku),
          data: { type: "SKU", sku } as Found,
        })),
        ...sets.map((set) => ({
          value: set.id,
          label: set.name,
          data: { type: "SET", set } as Found,
        })),
      ],
      note: isFull ? `แสดงอย่างละไม่เกิน ${RESULT_LIMIT} รายการ พิมพ์เพื่อค้นหา` : undefined,
    }
  }

  return (
    <Autocomplete
      clearOnSelect
      showRetry
      ariaLabel="ค้นหาชื่อสินค้า เซ็ต หรือรหัส SKU"
      placeholder="ค้นหาชื่อสินค้า เซ็ต หรือรหัส SKU"
      emptyText="ไม่พบสินค้าหรือเซ็ตที่เปิดขาย"
      maxLength={MAX_SEARCH_LENGTH}
      options={loadOptions}
      renderOption={({ data }) =>
        data && (data.type === "SKU" ? <SkuOption sku={data.sku} /> : <SetOption set={data.set} />)
      }
      onChange={({ data }) => {
        if (data?.type === "SKU") onAddSku(data.sku)
        if (data?.type === "SET") onAddSet(data.set)
      }}
    />
  )
}
