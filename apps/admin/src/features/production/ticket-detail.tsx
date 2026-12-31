"use client"

import Link from "next/link"
import { useState, type ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { Printer } from "lucide-react"

import { Header } from "@/components/layout/header"
import { CardBody } from "@/components/shared/card-body"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { buttonVariants } from "@/components/ui/button"
import { FulfillmentLabel, OrderAllergies, OrderStatusBadge } from "@/features/order"
import { formatThaiDateTime } from "@/lib/day"
import { isShowingOldData } from "@/lib/old-data"
import { formatOrderNumber } from "@/lib/order-ref"
import { isImageLinkOld } from "@/lib/signed-link"

import { LoadError } from "./load-error"
import { getTicketPrintPath, LARGE_BUTTON } from "./production.const"
import { hasContentChanged } from "./production.display"
import { productionQueries } from "./production.queries"
import type { ProductionType } from "./production.types"
import { StaleNotice } from "./stale-notice"
import { TicketActions } from "./ticket-actions"
import { TicketDue } from "./ticket-due"
import { TicketItems } from "./ticket-items"
import { backToBoardLink, TicketNotFound } from "./ticket-not-found"

export function TicketDetail({ id }: { id: string }) {
  const query = useQuery(productionQueries.detail(id))
  const { data, dataUpdatedAt, isFetching, refetch } = query

  if (data === null) return <TicketNotFound />

  if (data) {
    return (
      <TicketContent
        ticket={data.ticket}
        dataUpdatedAt={dataUpdatedAt}
        onImageError={() => {
          // หลายรูปเสียพร้อมกันได้ ให้โหลดครั้งเดียว
          if (isImageLinkOld(data.linksLoadedAt, Date.now())) void refetch({ cancelRefetch: false })
        }}
        notice={
          isShowingOldData(query) && (
            <StaleNotice
              dataUpdatedAt={dataUpdatedAt}
              warning="อาจไม่ใช่ล่าสุด รวมถึงการแพ้อาหาร"
              isLoading={isFetching}
              onRetry={() => void refetch()}
            />
          )
        }
      />
    )
  }

  return (
    <div className="p-4">
      <Header title="ใบงาน" actionButton={backToBoardLink} />
      <CardBody>
        {isFetching ? <FormSkeleton fields={4} /> : <LoadError onRetry={() => void refetch()} />}
      </CardBody>
    </div>
  )
}

type ContentProps = {
  ticket: ProductionType.Ticket
  dataUpdatedAt: number
  notice: ReactNode
  onImageError: () => void
}

function TicketContent({ ticket, dataUpdatedAt, notice, onImageError }: ContentProps) {
  // ใบงานโหลดใหม่เอง ถ้าไม่จำไว้ ครัวจะกดทำต่อโดยไม่รู้ว่าข้อมูลบนจอเปลี่ยนไปแล้ว
  const [seen, setSeen] = useState(ticket)

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex-1 space-y-4 p-4">
        <Header
          title={`ใบงาน ${formatOrderNumber(ticket.number)}`}
          actionButton={
            <>
              <Link
                href={getTicketPrintPath(ticket.id)}
                target="_blank"
                className={buttonVariants({ variant: "outline", className: LARGE_BUTTON })}
              >
                <Printer />
                พิมพ์ใบงาน
                <span className="sr-only">(เปิดแท็บใหม่)</span>
              </Link>
              {backToBoardLink}
            </>
          }
        />
        <OrderAllergies
          customerAllergies={ticket.customerAllergies}
          allergyNote={ticket.allergyNote}
        />
        <div className="space-y-2">
          <TicketDue ticket={ticket} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <OrderStatusBadge status={ticket.status} />
            <FulfillmentLabel fulfillment={ticket.fulfillment} />
            {ticket.editedAt && (
              <span className="text-muted-foreground-strong">
                แก้ไขล่าสุดเมื่อ {formatThaiDateTime(ticket.editedAt)}
              </span>
            )}
          </div>
        </div>
        <TicketItems ticket={ticket} onImageError={onImageError} />
      </div>
      <div
        data-slot="ticket-actions"
        className="sticky bottom-0 z-10 space-y-4 border-t bg-background p-4"
      >
        {/* อยู่กับปุ่ม เพราะครัวอาจเลื่อนลงไปอ่านรายละเอียดอยู่ */}
        {notice}
        <TicketActions
          ticket={ticket}
          dataUpdatedAt={dataUpdatedAt}
          isChanged={hasContentChanged(seen, ticket)}
          onReviewed={() => setSeen(ticket)}
        />
      </div>
    </div>
  )
}
