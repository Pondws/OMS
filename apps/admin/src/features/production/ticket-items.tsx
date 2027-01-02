import { CardBody } from "@/components/shared/card-body"
import { SignedImages } from "@/components/shared/signed-images"

import { getPrepareText, getQuantityText } from "./production.display"
import type { ProductionType } from "./production.types"

const TYPE_TEXT = { CUSTOM: "เค้กสั่งทำ", SET: "เซ็ต" }

type Props = {
  ticket: Pick<ProductionType.Ticket, "items" | "instructions">
  onImageError: () => void
}

function TicketItem({
  item,
  onImageError,
}: {
  item: ProductionType.Item
  onImageError: () => void
}) {
  return (
    <li className="space-y-3 py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 wrap-anywhere">
          <p className="text-xl font-semibold">{item.name}</p>
          <p className="text-base text-muted-foreground-strong">
            {item.type === "SKU" ? item.variantLabel : TYPE_TEXT[item.type]}
          </p>
        </div>
        <p className="shrink-0 text-xl font-semibold tabular-nums">{getQuantityText(item)}</p>
      </div>

      {item.components.length > 0 && (
        <ul className="divide-y rounded-md bg-muted px-4 text-base">
          {item.components.map(({ name, variantLabel, quantity }, index) => (
            // ของในเซ็ตไม่มี id และลำดับมาจาก API
            <li key={index} className="flex items-start justify-between gap-4 py-2">
              <span className="min-w-0 wrap-anywhere">
                {name}
                {variantLabel && ` (${variantLabel})`}
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                {getPrepareText(quantity, item.quantity)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {item.cakeMessage && (
        <div className="rounded-md border border-brand-yellow bg-brand-yellow-soft p-4">
          <p className="text-sm text-muted-foreground-strong">ข้อความบนเค้ก</p>
          <p className="text-5xl font-semibold wrap-anywhere whitespace-pre-line">
            {item.cakeMessage}
          </p>
        </div>
      )}

      {item.details && (
        <p className="text-base wrap-anywhere whitespace-pre-line">{item.details}</p>
      )}

      {item.images.length > 0 && (
        <SignedImages label="รูปตัวอย่าง" images={item.images} onError={onImageError} />
      )}
    </li>
  )
}

export function TicketItems({ ticket: { items, instructions }, onImageError }: Props) {
  return (
    <CardBody title="รายการ">
      <ul className="divide-y">
        {items.map((item, index) => (
          // รายการไม่มี id และลำดับมาจาก API
          <TicketItem key={index} item={item} onImageError={onImageError} />
        ))}
      </ul>
      {instructions && (
        <div className="mt-4 border-t pt-4 text-base">
          <p className="font-semibold">คำขอพิเศษ</p>
          <p className="wrap-anywhere whitespace-pre-line">{instructions}</p>
        </div>
      )}
    </CardBody>
  )
}
