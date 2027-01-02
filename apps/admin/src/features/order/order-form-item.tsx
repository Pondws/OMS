import { Pencil, Trash2 } from "lucide-react"

import { SignedImages } from "@/components/shared/signed-images"
import { Button } from "@/components/ui/button"
import { formatBaht } from "@/lib/format-money"

import { canAcceptPrice, type Shortage } from "./order-form.items"
import { getMaxQuantity, getMaxQuantityText } from "./order-form.schema"
import { getPriceChangeText, getUsableSet, isFixedSet } from "./order-form.sets"
import type { OrderFormItem, SavedSetItem, SetItem, SkuItem } from "./order-form.values"
import { useImageLinks } from "./order-image-links"
import { QuantityField } from "./quantity-field"
import { SetContents } from "./set-contents"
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

type SetRefusalProps = {
  item: SetItem
  refusal: NonNullable<SetItem["refusal"]>
  onEdit: () => void
  onRemove: () => void
  onRestore: () => void
}

function SetRefusal({ item, refusal, onEdit, onRemove, onRestore }: SetRefusalProps) {
  const isChanged = refusal.reason === "SET_CHANGED"
  const canUse = getUsableSet(item) !== null
  const wayOut = item.saved ? "ใช้ของเดิมในราคาเดิม" : "ลบออกจากออเดอร์"
  const closedNames = isChanged
    ? []
    : item.components
        .filter(({ skuId }) => refusal.skuIds.includes(skuId))
        .map(({ name, variantLabel }) => (variantLabel ? `${name} (${variantLabel})` : name))

  return (
    <div
      data-invalid="true"
      tabIndex={-1}
      className="flex scroll-mt-20 flex-wrap items-center justify-between gap-3 rounded-md border border-destructive bg-destructive-soft p-3 text-sm outline-none"
    >
      <div className="min-w-0 flex-1 basis-60 wrap-anywhere">
        <p className="font-semibold text-destructive">
          {isChanged && canUse && "เซ็ตนี้ถูกแก้ไขหลังจากที่เลือกของ"}
          {isChanged && !canUse && `เซ็ตนี้ขายไม่ได้แล้ว กรุณา${wayOut}`}
          {!isChanged && `ไม่ได้ขายแล้ว: ${[...new Set(closedNames)].join(", ")}`}
        </p>
        {isChanged && canUse && <p>ตรวจราคาและของที่เลือกอีกครั้ง</p>}
        {!isChanged && <p>{canUse ? `เลือกของแทน หรือ${wayOut}` : `เซ็ตนี้ขายไม่ได้ กรุณา${wayOut}`}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {canUse && (
          <Button id={item.saved && getEditButtonId(item.key)} variant="outline" onClick={onEdit}>
            {isChanged ? "ใช้เซ็ตล่าสุด" : "เลือกของใหม่"}
          </Button>
        )}
        {item.saved && (
          <Button variant="outline" onClick={onRestore}>
            ใช้ของเดิม
          </Button>
        )}
        {!canUse && !item.saved && (
          <Button variant="outline" onClick={onRemove}>
            ลบออกจากออเดอร์
          </Button>
        )}
      </div>
    </div>
  )
}

type SavedSetActionsProps = {
  item: SavedSetItem | SetItem
  onEdit: () => void
  onRestore: () => void
}

/** เปลี่ยนของในเซ็ตที่อยู่ในออเดอร์แล้ว */
function SavedSetActions({ item, onEdit, onRestore }: SavedSetActionsProps) {
  const canChange = item.type === "SET" || item.canChange

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        id={getEditButtonId(item.key)}
        variant="outline"
        size="sm"
        disabled={!canChange}
        aria-label={`เปลี่ยนของในเซ็ต ${item.name}`}
        onClick={onEdit}
      >
        <Pencil />
        เปลี่ยนของในเซ็ต
      </Button>
      {item.type === "SET" && (
        <Button
          variant="outline"
          size="sm"
          aria-label={`ใช้ของเดิมของ ${item.name}`}
          onClick={onRestore}
        >
          ใช้ของเดิม
        </Button>
      )}
      {!canChange && (
        <p className="text-sm text-muted-foreground-strong">เซ็ตนี้ขายไม่ได้แล้ว จึงเปลี่ยนของไม่ได้</p>
      )}
    </div>
  )
}

const TYPE_TEXT = { CUSTOM: "เค้กสั่งทำ", SET: "เซ็ต", SAVED_SET: "เซ็ต" }

const canEdit = (item: OrderFormItem) =>
  item.type === "CUSTOM" ||
  (item.type === "SET" && !item.saved && !isFixedSet(item.set) && getUsableSet(item) !== null)

/** ใช้พาโฟกัสกลับมาเมื่อปุ่มที่เปิดแผงหายไปแล้ว */
export const getEditButtonId = (key: string) => `edit-item-${key}`

type Props = {
  item: OrderFormItem
  lineTotal: string
  shortages: Map<string, Shortage>
  quantityError?: string
  onQuantityChange: (quantity: string) => void
  onAcceptPrice: () => void
  onEdit: () => void
  onRemove: () => void
  /** กลับไปใช้ของเดิมของเซ็ตที่บันทึกแล้ว */
  onRestore: () => void
}

export function OrderFormItemCard({
  item,
  lineTotal,
  shortages,
  quantityError,
  onQuantityChange,
  onAcceptPrice,
  onEdit,
  onRemove,
  onRestore,
}: Props) {
  const max = getMaxQuantity(item)
  const isSet = item.type === "SET" || item.type === "SAVED_SET"
  const isChangedSet = item.type === "SET" && !!item.saved
  const isSaved = (item.type === "SKU" && item.saved) || item.type === "SAVED_SET"

  return (
    <li className="space-y-3 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start gap-4 @min-[26rem]:flex-nowrap">
        <div className="min-w-0 flex-1 basis-full text-sm wrap-anywhere @min-[26rem]:basis-0">
          <p className="text-base font-semibold">{item.name}</p>
          <p className="text-muted-foreground-strong">
            {item.type === "SKU" ? item.variantLabel : TYPE_TEXT[item.type]}
            {isChangedSet && " · เปลี่ยนของแล้ว ยังไม่ได้บันทึก"}
          </p>
          <p className="text-muted-foreground tabular-nums">
            {formatBaht(item.unitPrice)} {isSet ? "ต่อเซ็ต" : "ต่อชิ้น"}
            {isSaved && " (ราคาตอนสั่ง)"}
          </p>
          <SetPriceChange item={item} />
          {max !== null && !quantityError && <p>{getMaxQuantityText(item, max)}</p>}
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
          {canEdit(item) && (
            <Button
              id={getEditButtonId(item.key)}
              variant="ghost"
              size="icon"
              aria-label={`แก้ไข ${item.name}`}
              onClick={onEdit}
            >
              <Pencil />
            </Button>
          )}
          <Button variant="ghost" size="icon" aria-label={`ลบ ${item.name}`} onClick={onRemove}>
            <Trash2 />
          </Button>
        </div>
      </div>

      {isSet && <SetContents components={item.components} />}
      {(item.type === "SAVED_SET" || (item.type === "SET" && item.saved && !item.refusal)) && (
        <SavedSetActions item={item} onEdit={onEdit} onRestore={onRestore} />
      )}
      <StockWarning item={item} shortages={shortages} />
      {item.type === "SKU" && item.refusal && (
        <ItemRefusal item={item} refusal={item.refusal} onAccept={onAcceptPrice} />
      )}
      {item.type === "SET" && item.refusal && (
        <SetRefusal
          item={item}
          refusal={item.refusal}
          onEdit={onEdit}
          onRemove={onRemove}
          onRestore={onRestore}
        />
      )}
      {item.type === "CUSTOM" && <CustomCakeDetails item={item} />}
    </li>
  )
}

/** ราคาต่อเซ็ตก่อนและหลังเปลี่ยนของ เมื่อไม่เท่ากัน */
export function SetPriceChange({ item }: { item: OrderFormItem }) {
  if (item.type !== "SET" || !item.saved) return null
  const text = getPriceChangeText(item.saved.unitPrice, item.unitPrice)
  return text && <p className="text-warning tabular-nums">{text}</p>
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
