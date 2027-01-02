import Link from "next/link"
import { ImageIcon, TriangleAlert } from "lucide-react"

import { StatusBadge } from "@/components/shared/status-badge"
import { FulfillmentLabel } from "@/features/order"
import { formatThaiDateTime } from "@/lib/day"
import { formatOrderNumber } from "@/lib/order-ref"

import { getTicketPath } from "./production.const"
import { getPrepareText } from "./production.display"
import type { ProductionType } from "./production.types"
import { TicketDue } from "./ticket-due"

const MAX_ITEMS = 5
const MAX_COMPONENTS = 5

function SetContents({ components, quantity }: ProductionType.ListItem["items"][number]) {
  const hiddenCount = components.length - MAX_COMPONENTS
  return (
    <ul className="text-sm text-muted-foreground-strong">
      {components.slice(0, MAX_COMPONENTS).map((component, index) => (
        // ของในเซ็ตไม่มี id และลำดับมาจาก API
        <li key={index}>
          {component.name}
          {component.variantLabel && ` (${component.variantLabel})`}{" "}
          <span className="tabular-nums">{getPrepareText(component.quantity, quantity)}</span>
        </li>
      ))}
      {hiddenCount > 0 && <li>และอีก {hiddenCount.toLocaleString()} อย่าง ดูในใบงาน</li>}
    </ul>
  )
}

export function TicketCard({ ticket }: { ticket: ProductionType.ListItem }) {
  const { items, editedAt, imageCount } = ticket
  const hiddenCount = items.length - MAX_ITEMS

  return (
    <article className="relative space-y-3 rounded-md border bg-card p-4 hover:border-selected-border has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
      <div className="space-y-1">
        <TicketDue ticket={ticket} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <h3 className="text-base font-semibold tabular-nums">
            <Link
              href={getTicketPath(ticket.id)}
              // ทั้งการ์ดกดได้ แต่โปรแกรมอ่านหน้าจอได้ยินแค่ชื่อใบงาน
              className="outline-none after:absolute after:inset-0"
            >
              ใบงาน {formatOrderNumber(ticket.number)}
            </Link>
          </h3>
          <FulfillmentLabel fulfillment={ticket.fulfillment} />
        </div>
      </div>

      {(ticket.hasAllergy || imageCount > 0) && (
        <div className="flex flex-wrap gap-2">
          {ticket.hasAllergy && (
            <StatusBadge tone="error" icon={TriangleAlert}>
              แพ้อาหาร
            </StatusBadge>
          )}
          {imageCount > 0 && (
            <StatusBadge tone="neutral" icon={ImageIcon}>
              มีรูป {imageCount.toLocaleString()} รูป
            </StatusBadge>
          )}
        </div>
      )}

      <ul className="space-y-2">
        {items.slice(0, MAX_ITEMS).map((item, index) => (
          // รายการไม่มี id และลำดับมาจาก API
          <li key={index} className="flex gap-2 wrap-anywhere">
            <span className="shrink-0 font-semibold tabular-nums">
              {item.quantity.toLocaleString()} {item.type === "SET" && "เซ็ต "}×
            </span>
            <div className="min-w-0">
              <p>
                {item.name}
                {item.variantLabel && (
                  <span className="text-muted-foreground-strong"> ({item.variantLabel})</span>
                )}
              </p>
              {item.components.length > 0 && <SetContents {...item} />}
              {item.cakeMessage && (
                <p className="font-semibold whitespace-pre-line">“{item.cakeMessage}”</p>
              )}
            </div>
          </li>
        ))}
      </ul>
      {hiddenCount > 0 && (
        <p className="text-sm font-medium">และอีก {hiddenCount.toLocaleString()} รายการ ดูในใบงาน</p>
      )}

      {editedAt && (
        <p className="text-sm text-muted-foreground-strong">
          แก้ไขล่าสุดเมื่อ {formatThaiDateTime(editedAt)}
        </p>
      )}
    </article>
  )
}
