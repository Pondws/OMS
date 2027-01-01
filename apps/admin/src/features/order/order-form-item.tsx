import { Pencil, Trash2 } from "lucide-react"

import { SignedImages } from "@/components/shared/signed-images"
import { Button } from "@/components/ui/button"
import { formatBaht } from "@/lib/format-money"

import { canAcceptPrice } from "./order-form.items"
import { getMaxQuantity, getMaxQuantityText } from "./order-form.schema"
import type { OrderFormItem, SkuItem } from "./order-form.values"
import { useImageLinks } from "./order-image-links"
import { QuantityField } from "./quantity-field"
import { StockWarning } from "./stock-warning"

const REFUSAL_TEXT = {
  PRICE_CHANGED: "ราคาเปลี่ยนไปแล้ว",
  INACTIVE: "สินค้านี้ปิดการขายแล้ว กรุณาลบออกจากออเดอร์",
  DELETED: "สินค้านี้ถูกลบแล้ว กรุณาลบออกจากออเดอร์",
  NOT_FOUND: "ไม่พบสินค้านี้แล้ว กรุณาลบออกจากออเดอร์",
}

type RefusalProps = {
  item: SkuItem
  refusal: NonNullable<SkuItem["refusal"]>
  onAccept: () => void
}

function ItemRefusal({ item, refusal, onAccept }: RefusalProps) {
  return (
    <div
      data-invalid="true"
      tabIndex={-1}
      className="flex scroll-mt-20 flex-wrap items-center justify-between gap-3 rounded-md border border-destructive bg-destructive-soft p-3 text-sm outline-none"
    >
      {canAcceptPrice(refusal) && refusal.currentPrice ? (
        <>
          <p>
            <span className="font-semibold text-destructive">{REFUSAL_TEXT.PRICE_CHANGED}</span> จาก{" "}
            <span className="tabular-nums">{formatBaht(item.unitPrice)}</span> เป็น{" "}
            <span className="font-semibold tabular-nums">{formatBaht(refusal.currentPrice)}</span>
          </p>
          <Button variant="outline" onClick={onAccept}>
            ใช้ราคาใหม่
          </Button>
        </>
      ) : (
        <p className="font-semibold text-destructive">{REFUSAL_TEXT[refusal.reason]}</p>
      )}
    </div>
  )
}

type Props = {
  item: OrderFormItem
  lineTotal: string
  quantityError?: string
  onQuantityChange: (quantity: string) => void
  onAcceptPrice: () => void
  onEdit: () => void
  onRemove: () => void
}

export function OrderFormItemCard({
  item,
  lineTotal,
  quantityError,
  onQuantityChange,
  onAcceptPrice,
  onEdit,
  onRemove,
}: Props) {
  const max = getMaxQuantity(item)

  return (
    <li className="space-y-3 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start gap-4 @min-[26rem]:flex-nowrap">
        <div className="min-w-0 flex-1 basis-full text-sm wrap-anywhere @min-[26rem]:basis-0">
          <p className="text-base font-semibold">{item.name}</p>
          <p className="text-muted-foreground-strong">
            {item.type === "CUSTOM" ? "เค้กสั่งทำ" : item.variantLabel}
          </p>
          <p className="text-muted-foreground tabular-nums">
            {formatBaht(item.unitPrice)} ต่อชิ้น
            {item.type === "SKU" && item.saved && " (ราคาตอนสั่ง)"}
          </p>
          {max !== null && !quantityError && <p>{getMaxQuantityText(max)}</p>}
        </div>
        <QuantityField
          itemName={item.name}
          value={item.quantity}
          max={max ?? undefined}
          error={quantityError}
          onChange={onQuantityChange}
        />
        <p className="shrink-0 pt-2 text-right font-semibold tabular-nums @min-[26rem]:w-28">
          {formatBaht(lineTotal)}
        </p>
        <div className="flex shrink-0">
          {item.type === "CUSTOM" && (
            <Button variant="ghost" size="icon" aria-label={`แก้ไข ${item.name}`} onClick={onEdit}>
              <Pencil />
            </Button>
          )}
          <Button variant="ghost" size="icon" aria-label={`ลบ ${item.name}`} onClick={onRemove}>
            <Trash2 />
          </Button>
        </div>
      </div>

      <StockWarning item={item} />
      {item.type === "SKU" && item.refusal && (
        <ItemRefusal item={item} refusal={item.refusal} onAccept={onAcceptPrice} />
      )}
      {item.type === "CUSTOM" && <CustomCakeDetails item={item} />}
    </li>
  )
}

export function CustomCakeDetails({ item }: { item: Extract<OrderFormItem, { type: "CUSTOM" }> }) {
  const toLink = useImageLinks()

  return (
    <>
      {item.details && <p className="text-sm wrap-anywhere whitespace-pre-line">{item.details}</p>}
      {item.cakeMessage && (
        <p className="text-sm wrap-anywhere whitespace-pre-line">
          <span className="text-muted-foreground-strong">ข้อความบนเค้ก: </span>
          <span className="font-semibold">{item.cakeMessage}</span>
        </p>
      )}
      {item.images.length > 0 && <SignedImages label="รูปตัวอย่าง" images={item.images.map(toLink)} />}
    </>
  )
}
