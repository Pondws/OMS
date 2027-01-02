"use client"

import { useRouter } from "next/navigation"
import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { OldDataNotice } from "@/components/shared/old-data-notice"
import { ViewTabs } from "@/components/shared/view-tabs"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { useListQuery } from "@/hooks/use-list-query"
import { clearedFilters, hasActiveFilters } from "@/lib/list-filters"
import { getOrderPath } from "@/lib/order-ref"

import { CheckSlipSheet } from "./check-slip-sheet"
import { PaymentFilters } from "./payment-filters"
import { PaymentTotals } from "./payment-totals"
import { paymentColumns } from "./payment.columns"
import { PAYMENT, PAYMENT_SORTS, VIEW_TEXT } from "./payment.const"
import { clearableFilters, defaultPaymentFilters, normalizePaymentFilters } from "./payment.filters"
import { paymentQueries } from "./payment.queries"
import type { PaymentType } from "./payment.types"
import { useSlipCheck } from "./use-slip-check"

export function PaymentTable() {
  const router = useRouter()
  const { values, setFilters, response, tableProps } = useListQuery({
    defaultValues: defaultPaymentFilters,
    query: paymentQueries.list,
    sortKeys: PAYMENT_SORTS,
    normalize: normalizePaymentFilters,
    keepPrevious: true,
  })
  const { isOldData, isPlaceholderData } = tableProps
  const counts = useQuery(paymentQueries.counts())
  const { containerRef, open, sheet } = useSlipCheck(tableProps.data)
  const columns = useMemo(() => paymentColumns(open), [open])
  const isFiltered = hasActiveFilters(clearableFilters, values)
  const isPendingView = values.view === "pending"

  const reload = () => {
    void tableProps.onRetry()
    void counts.refetch()
  }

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
    <Tabs
      value={values.view}
      onValueChange={changeView}
      ref={containerRef}
      tabIndex={-1}
      className="h-full gap-0 overflow-hidden p-4 outline-none"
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
            />
            <PaymentFilters
              values={values}
              onChange={setFilters}
              isFiltered={isFiltered}
              onClear={clearFilters}
            />
            {isOldData && (
              <OldDataNotice
                description={
                  isPlaceholderData
                    ? "รายการด้านล่างยังเป็นของหน้า ตัวกรอง หรือการเรียงก่อนหน้า"
                    : "รายการและยอดเงินด้านล่างอาจไม่ใช่ล่าสุด"
                }
                isLoading={tableProps.isLoading}
                onRetry={reload}
              />
            )}
            {isPendingView ? (
              // ยอดรับและยอดคืนของแท็บนี้เป็น 0 เสมอ
              <p className="text-sm text-muted-foreground-strong">
                ค่าเริ่มต้นเรียงจากสลิปที่รอนานสุด ยอดเหล่านี้ยังไม่นับเป็นเงินที่รับจนกว่าจะตรวจผ่าน
              </p>
            ) : (
              <PaymentTotals
                totals={isPlaceholderData ? undefined : response?.totals}
                isLoading={tableProps.isLoading}
              />
            )}
          </div>
        }
      />

      <TabsContent value={values.view} className="min-h-0">
        <DataTable
          columns={columns}
          {...tableProps}
          // เตือนไว้เหนือยอดรวมแล้ว เพราะยอดรวมก็อาจเก่าด้วย
          isOldData={false}
          isFiltered={isFiltered}
          onClearFilters={clearFilters}
          getRowId={(row) => row.id}
          onRowClick={({ order }) => router.push(getOrderPath(order.id))}
          emptyTitle={isPendingView ? "ไม่มีสลิปรอตรวจ" : `ยังไม่มี${PAYMENT.name}`}
          emptyDescription={isPendingView ? undefined : "เมื่อบันทึกรับหรือคืนเงินในออเดอร์ รายการจะแสดงที่นี่"}
        />
      </TabsContent>

      {sheet && <CheckSlipSheet key={sheet.key} payment={sheet.payment} {...sheet.props} />}
    </Tabs>
  )
}
