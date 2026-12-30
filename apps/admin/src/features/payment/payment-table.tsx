"use client"

import { useRouter } from "next/navigation"
import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { ViewTabs } from "@/components/shared/view-tabs"
import { useListQuery } from "@/hooks/use-list-query"
import { clearedFilters, hasActiveFilters } from "@/lib/list-filters"
import { MODULE_PAGES } from "@/lib/module-pages"

import { CheckSlipSheet } from "./check-slip-sheet"
import { PaymentFilters } from "./payment-filters"
import { PaymentTotals } from "./payment-totals"
import { paymentColumns } from "./payment.columns"
import { PAYMENT, VIEW_TEXT } from "./payment.const"
import { clearableFilters, defaultPaymentFilters, normalizePaymentFilters } from "./payment.filters"
import { paymentQueries } from "./payment.queries"
import type { PaymentType } from "./payment.types"
import { useSlipCheck } from "./use-slip-check"

// ห้ามห่อด้วย memo เพราะ React จะสร้างตารางใหม่ทุกครั้งที่ Next.js ส่งหน้าใหม่ แถวเดิมจึงหาย
export function PaymentTable() {
  const router = useRouter()
  const { values, setFilters, response, tableProps } = useListQuery({
    defaultValues: defaultPaymentFilters,
    query: paymentQueries.list,
    normalize: normalizePaymentFilters,
    keepPrevious: true,
  })
  const counts = useQuery(paymentQueries.counts())
  const { containerRef, open, sheet } = useSlipCheck(tableProps.data)
  const columns = useMemo(() => paymentColumns(open), [open])
  const isFiltered = hasActiveFilters(clearableFilters, values)
  const isPendingView = values.view === "pending"

  const changeView = (view: PaymentType.View) => {
    setFilters(normalizePaymentFilters({ ...values, view }))
    // ไม่งั้นตัวเลขบนแท็บอาจเก่ากว่ารายการที่เพิ่งโหลด
    void counts.refetch()
  }

  const clearFilters = () => {
    setFilters(clearedFilters(clearableFilters))
    // ปุ่มที่กดหายไปหลังล้าง โฟกัสจะได้ไม่หลุดไปต้นหน้า
    containerRef.current?.focus()
  }

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="flex h-full flex-col overflow-hidden p-4 outline-none"
    >
      <Header
        title={PAYMENT.name}
        filterBox={
          <div className="space-y-3">
            <ViewTabs
              views={[
                { value: "all", label: VIEW_TEXT.all },
                { value: "pending", label: VIEW_TEXT.pending, count: counts.data?.pending },
              ]}
              value={values.view}
              onChange={changeView}
            />
            <PaymentFilters
              values={values}
              onChange={setFilters}
              isFiltered={isFiltered}
              onClear={clearFilters}
            />
            {isPendingView ? (
              // ยอดรับและยอดคืนของแท็บนี้เป็น 0 เสมอ
              <p className="text-sm text-muted-foreground-strong">
                เรียงจากสลิปที่รอนานสุด ยอดเหล่านี้ยังไม่นับเป็นเงินที่รับจนกว่าจะตรวจผ่าน
              </p>
            ) : (
              <PaymentTotals totals={response?.totals} isLoading={tableProps.isLoading} />
            )}
          </div>
        }
      />

      <DataTable
        columns={columns}
        {...tableProps}
        isFiltered={isFiltered}
        onClearFilters={clearFilters}
        getRowId={(row) => row.id}
        onRowClick={({ order }) => router.push(`${MODULE_PAGES.order.path}/${order.id}`)}
        emptyTitle={isPendingView ? "ไม่มีสลิปรอตรวจ" : `ยังไม่มี${PAYMENT.name}`}
        emptyDescription={isPendingView ? undefined : "เมื่อบันทึกรับหรือคืนเงินในออเดอร์ รายการจะแสดงที่นี่"}
      />

      {sheet && <CheckSlipSheet key={sheet.key} payment={sheet.payment} {...sheet.props} />}
    </div>
  )
}
