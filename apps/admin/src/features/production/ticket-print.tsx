"use client"

import { useEffect, useRef } from "react"
import { useQuery } from "@tanstack/react-query"
import { Printer } from "lucide-react"

import { ErrorState } from "@/components/shared/error-state"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { handleError, isResultUnknown } from "@/lib/handle-error"

import { LARGE_BUTTON } from "./production.const"
import { getPageCss } from "./production.print"
import { ticketPrintQuery } from "./production.queries"
import type { ProductionType } from "./production.types"
import { TicketNotFound } from "./ticket-not-found"
import { TicketPaper } from "./ticket-paper"

const PAPER_WEIGHTS = [500, 700]

/** ขอฟอนต์เอง เพราะ `document.fonts.ready` ผ่านได้ก่อนที่เบราว์เซอร์จะเริ่มโหลดฟอนต์ของข้อความนี้ */
const loadFonts = async (paper: HTMLElement) => {
  const { fontFamily } = getComputedStyle(paper)
  // โหลดฟอนต์ไม่ได้ก็ยังพิมพ์ด้วยฟอนต์ของเครื่อง เพราะวัดความยาวหลังจากนี้
  await Promise.allSettled(
    PAPER_WEIGHTS.map((weight) =>
      document.fonts.load(`${weight} 16px ${fontFamily}`, paper.textContent),
    ),
  )
  await document.fonts.ready
}

type SheetProps = { ticket: ProductionType.Ticket; loadedAt: number }

/** พิมพ์ครั้งเดียวต่อการโหลด 1 ครั้ง */
function PrintSheet({ ticket, loadedAt }: SheetProps) {
  const paperRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    // อยู่เฉพาะตอนหน้านี้เปิด ไม่งั้นหน้าอื่นจะพิมพ์ลงกระดาษ 80 มม. ไปด้วย
    const style = document.createElement("style")
    let isClosed = false

    void loadFonts(paper).then(() => {
      if (isClosed) return
      style.textContent = getPageCss(paper.getBoundingClientRect().height)
      document.head.append(style)
      window.print()
    })
    return () => {
      isClosed = true
      style.remove()
    }
  }, [loadedAt])

  return (
    <div className="mx-auto w-[80mm] bg-white shadow-md print:w-auto print:shadow-none">
      <TicketPaper ref={paperRef} ticket={ticket} printedAt={loadedAt} />
    </div>
  )
}

export function TicketPrint({ id }: { id: string }) {
  const { data, dataUpdatedAt, error, isFetching, isFetchedAfterMount, refetch } = useQuery(
    ticketPrintQuery(id),
  )

  // ใบงานใน cache อาจเก่า และหลังโหลดไม่สำเร็จต้องไม่เหลือใบเดิมให้พิมพ์
  if (!isFetchedAfterMount || (error && isFetching)) {
    return (
      <p role="status" className="flex items-center justify-center gap-2 p-10">
        <Spinner />
        กำลังโหลดใบงานล่าสุด...
      </p>
    )
  }

  if (error) {
    return (
      <div className="[&_button]:min-h-12">
        <ErrorState
          title="โหลดใบงานไม่สำเร็จ จึงยังไม่พิมพ์"
          description={
            isResultUnknown(error)
              ? "ติดต่อระบบไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง"
              : handleError(error)
          }
          onRetry={() => void refetch()}
        />
      </div>
    )
  }

  if (!data) return <TicketNotFound />

  return (
    <div className="space-y-4 p-4 print:p-0">
      <div className="flex flex-col items-center gap-2 text-center print:hidden">
        <Button className={LARGE_BUTTON} disabled={isFetching} onClick={() => void refetch()}>
          <Printer />
          {isFetching ? "กำลังโหลดข้อมูลล่าสุด..." : "พิมพ์อีกครั้ง"}
        </Button>
        <p className="text-sm text-muted-foreground-strong">
          กระดาษ 80 มม. ขอบเป็น 0 และขนาด 100% พิมพ์เสร็จแล้วปิดแท็บนี้ได้
        </p>
      </div>
      <PrintSheet ticket={data.ticket} loadedAt={dataUpdatedAt} />
    </div>
  )
}
