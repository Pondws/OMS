import Link from "next/link"
import { CircleAlert } from "lucide-react"

import { RowMenu } from "@/components/shared/row-menu"
import { ActiveBadge, StatusBadge } from "@/components/shared/status-badge"
import { Thumbnail } from "@/components/shared/thumbnail"
import { SALE_STATUS_TEXT } from "@/features/product/product.const"
import type { RowActions } from "@/hooks/use-row-actions"
import { formatBaht } from "@/lib/format-money"
import { cn } from "@/lib/utils"

import { PRODUCT_SET } from "./product-set.const"
import { getBlockerTexts, getContents, getSaving, hasChoice } from "./product-set.display"
import type { ProductSetType } from "./product-set.types"

type Props = {
  set: ProductSetType.ProductSet
  actions: RowActions
}

export function ProductSetCard({ set, actions }: Props) {
  const contents = getContents(set)
  const saving = getSaving(set.minSaving, hasChoice(set))
  const isBlocked = set.blockers.length > 0

  return (
    <li className="relative flex min-w-0 flex-col gap-3 rounded-md border bg-card p-4 text-sm transition-colors hover:bg-muted/50">
      <div className="flex items-start gap-3">
        <Thumbnail url={set.image?.url} size="xl" />
        <div className="min-w-0 flex-1 space-y-2">
          <h2 className="text-base font-semibold wrap-anywhere">
            <Link
              href={PRODUCT_SET.path.edit(set.id)}
              className="outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:outline-2 focus-visible:after:outline-ring"
            >
              {set.name}
            </Link>
          </h2>
          <div className="flex flex-wrap gap-2">
            <ActiveBadge
              status={set.status}
              activeText={SALE_STATUS_TEXT.ACTIVE}
              inactiveText={SALE_STATUS_TEXT.INACTIVE}
            />
            {set.status === "ACTIVE" && isBlocked && (
              <StatusBadge tone="warning" icon={CircleAlert}>
                ขายไม่ได้ตอนนี้
              </StatusBadge>
            )}
          </div>
        </div>
        {/* ลิงก์ของชื่อเซ็ตคลุมทั้งการ์ด เมนูจึงต้องอยู่เหนือลิงก์ */}
        <div className="relative z-10">
          <RowMenu
            name={set.name}
            status={set.status}
            statusText={SALE_STATUS_TEXT}
            canEdit={actions.canEdit}
            canDelete={actions.canDelete}
            onEdit={() => actions.onEdit(set)}
            onToggleStatus={() => actions.onToggleStatus(set)}
            onDelete={(trigger) => actions.onDelete(set, trigger)}
          />
        </div>
      </div>

      <ul aria-label="ของในเซ็ต" className="space-y-1 wrap-anywhere">
        {contents.map(({ id, text, isChoice }) => (
          <li key={id} className={cn(isChoice && "font-medium")}>
            {text}
          </li>
        ))}
      </ul>

      {isBlocked && (
        <ul
          aria-label="เหตุผลที่ขายไม่ได้"
          className="space-y-1 rounded-sm bg-warning-soft p-2 text-warning wrap-anywhere"
        >
          {getBlockerTexts(set.blockers).map((text, index) => (
            <li key={set.blockers[index].groupId}>{text}</li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-t pt-3">
        <div>
          <p className="text-lg font-semibold tabular-nums">{formatBaht(set.price)}</p>
          {saving && (
            <p className={saving.isWarning ? "text-warning" : "text-muted-foreground-strong"}>
              {saving.text}
            </p>
          )}
        </div>
        {!isBlocked && (
          <p className={set.available > 0 ? "text-muted-foreground-strong" : "text-warning"}>
            {set.available > 0
              ? `ขายได้ไม่เกิน ${set.available.toLocaleString()} เซ็ต`
              : "สต็อกไม่พอจัด 1 เซ็ต"}
          </p>
        )}
      </div>
    </li>
  )
}
