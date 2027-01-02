import { CardBody } from "@/components/shared/card-body"
import { SignedImages } from "@/components/shared/signed-images"
import { formatBaht } from "@/lib/format-money"

import { getSetGroups } from "./order.display"
import type { OrderType } from "./order.types"

type Props = {
  order: Pick<OrderType.Detail, "items" | "instructions">
  onImageError: () => void
}

const TYPE_TEXT = { CUSTOM: "เค้กสั่งทำ", SET: "เซ็ต" }

function SetContents({ components }: Pick<OrderType.Item, "components">) {
  return (
    <div className="space-y-2 rounded-md bg-muted p-3 text-sm wrap-anywhere">
      <p className="font-semibold">ของใน 1 เซ็ต</p>
      {getSetGroups(components).map((group) => (
        <div key={group.name}>
          {group.name && <p className="text-muted-foreground-strong">{group.name}</p>}
          <ul>
            {group.components.map(({ name, variantLabel, quantity, extraPrice }, index) => (
              // ของในเซ็ตไม่มี id และลำดับมาจาก API
              <li key={index} className="flex items-start justify-between gap-4">
                <span className="min-w-0">
                  {name}
                  {variantLabel && ` (${variantLabel})`}
                  {Number(extraPrice) > 0 && (
                    <span className="text-muted-foreground-strong">
                      {" "}
                      +{formatBaht(extraPrice)} ต่อชิ้น
                    </span>
                  )}
                </span>
                <span className="shrink-0 tabular-nums">{quantity.toLocaleString()} ชิ้น</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function OrderItem({ item, onImageError }: { item: OrderType.Item; onImageError: () => void }) {
  return (
    <li className="space-y-3 py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 text-sm wrap-anywhere">
          <p className="text-base font-semibold">{item.name}</p>
          <p className="text-muted-foreground-strong">
            {item.type === "SKU" ? item.variantLabel : TYPE_TEXT[item.type]}
          </p>
          {item.skuCode && (
            <p className="font-mono text-xs text-muted-foreground">{item.skuCode}</p>
          )}
        </div>
        <div className="shrink-0 text-right text-sm tabular-nums">
          <p className="text-base font-semibold">{formatBaht(item.lineTotal)}</p>
          <p className="text-muted-foreground-strong">
            {formatBaht(item.unitPrice)} × {item.quantity.toLocaleString()}
            {item.type === "SET" && " เซ็ต"}
          </p>
        </div>
      </div>

      {item.components.length > 0 && <SetContents components={item.components} />}

      {item.details && <p className="text-sm wrap-anywhere whitespace-pre-line">{item.details}</p>}

      {item.cakeMessage && (
        <div className="rounded-md border border-brand-yellow bg-brand-yellow-soft p-4">
          <p className="text-sm text-muted-foreground-strong">ข้อความบนเค้ก</p>
          <p className="text-2xl font-semibold wrap-anywhere whitespace-pre-line">
            {item.cakeMessage}
          </p>
        </div>
      )}

      {item.images.length > 0 && (
        <SignedImages label="รูปตัวอย่าง" images={item.images} onError={onImageError} />
      )}
    </li>
  )
}

export function OrderItems({ order, onImageError }: Props) {
  return (
    <CardBody title="รายการ">
      <ul className="divide-y">
        {order.items.map((item) => (
          <OrderItem key={item.id} item={item} onImageError={onImageError} />
        ))}
      </ul>
      {order.instructions && (
        <div className="mt-4 border-t pt-4 text-sm">
          <p className="font-semibold">คำขอพิเศษ</p>
          <p className="wrap-anywhere whitespace-pre-line">{order.instructions}</p>
        </div>
      )}
    </CardBody>
  )
}
