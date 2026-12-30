"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Lock } from "lucide-react"
import { toast } from "sonner"

import { Header } from "@/components/layout/header"
import { CardBody } from "@/components/shared/card-body"
import { ConflictNotice } from "@/components/shared/conflict-notice"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { LeaveDialog } from "@/components/shared/leave-dialog"
import { NewTabLink } from "@/components/shared/new-tab-link"
import { Button, buttonVariants } from "@/components/ui/button"
import { useLeaveGuard } from "@/hooks/use-leave-guard"
import { getFieldError, handleError, isNotFoundError } from "@/lib/handle-error"

import { OrderFormLayout } from "./order-form-layout"
import { buildUpdatePayload } from "./order-form.payload"
import {
  getEditValues,
  getSavedOrder,
  isCustomerReplaced,
  willClearNotes,
} from "./order-form.saved"
import { OrderImageLinks } from "./order-image-links"
import { OrderNotFound } from "./order-not-found"
import { formatOrderNumber, ORDER } from "./order.const"
import { orderQueries, updateOrderMutation } from "./order.queries"
import type { OrderType } from "./order.types"
import { UnknownResultNotice } from "./unknown-result-notice"
import { useOrderForm } from "./use-order-form"
import { useResendable } from "./use-resendable"

export function OrderEditForm({ id }: { id: string }) {
  const query = useQuery(orderQueries.detail(id))
  const { data, error, isFetching, isFetchedAfterMount, isError, isPaused, refetch } = query
  /** ออเดอร์ที่ฟอร์มเปิดขึ้นมา ข้อมูลที่โหลดใหม่ทีหลังต้องไม่ทับค่าที่กำลังกรอก */
  const [opened, setOpened] = useState<{ order: OrderType.Detail; version: number }>()

  // ข้อมูลใน cache อาจเก่า ถ้าเปิดฟอร์มจากชุดนั้นจะแก้เสร็จแล้วบันทึกไม่ได้
  if (!opened && data && isFetchedAfterMount && !isError) setOpened({ order: data, version: 0 })

  const reload = async () => {
    const latest = await refetch()
    if (!latest.isSuccess) {
      toast.error(handleError(latest.error))
      return
    }
    setOpened((current) => ({ order: latest.data, version: (current?.version ?? 0) + 1 }))
  }

  if (opened?.order.editing?.isAllowed) {
    const latest = data ?? opened.order
    return (
      <OrderImageLinks orders={[latest, opened.order]}>
        <EditForm
          key={opened.version}
          order={opened.order}
          latest={latest}
          isReloading={isFetching}
          onReload={reload}
        />
      </OrderImageLinks>
    )
  }

  if (isNotFoundError(error)) return <OrderNotFound />

  const backLink = (
    <Link href={ORDER.path.edit(id)} className={buttonVariants({ variant: "outline" })}>
      <ArrowLeft />
      กลับไปหน้าออเดอร์
    </Link>
  )
  if (opened) {
    return (
      <EmptyState
        icon={Lock}
        title={`แก้ไขออเดอร์ ${formatOrderNumber(opened.order.number)} ไม่ได้`}
        description={opened.order.editing?.blocker ?? "ออเดอร์นี้จบแล้ว หรือข้อมูลลูกค้าถูกลบแล้ว"}
        action={backLink}
      />
    )
  }

  return (
    <div className="p-4">
      <Header title={ORDER.text("update")} actionButton={backLink} />
      <CardBody>
        {isFetching && !isPaused ? <FormSkeleton fields={4} /> : <ErrorState onRetry={refetch} />}
      </CardBody>
    </div>
  )
}

type Props = {
  /** ตอนที่ฟอร์มเปิด */
  order: OrderType.Detail
  latest: OrderType.Detail
  isReloading: boolean
  onReload: () => Promise<void>
}

function EditForm({ order, latest, isReloading, onReload }: Props) {
  const router = useRouter()
  const orderPath = ORDER.path.edit(order.id)
  const orderName = `${ORDER.name} ${formatOrderNumber(order.number)}`
  const [saved] = useState(() => getSavedOrder(order))
  const state = useOrderForm({
    getInitialValues: () => getEditValues(order),
    firstStep: "review",
    saved,
  })
  /** ข้อความจาก API เมื่อบันทึกไม่ได้เพราะออเดอร์เปลี่ยนไปแล้ว */
  const [conflict, setConflict] = useState<string>()

  const { send, resend, unlock, isUnknown, unknownCount, isSending, isDone, mayExist } =
    useResendable({
      mutation: updateOrderMutation(useQueryClient(), order.id),
      onDone: () => {
        toast.success(`บันทึก${orderName} แล้ว`)
        router.replace(orderPath)
      },
      onRefused: (error) => {
        const message = getFieldError(error, "updatedAt")
        if (message) setConflict(message)
        else state.showRefusal(error)
      },
    })
  const isLocked = isSending || isUnknown

  // ระหว่างที่ยังไม่รู้ผล เวอร์ชันใหม่อาจมาจากการบันทึกครั้งนี้เอง ต้องให้ส่งซ้ำก่อนจึงรู้
  const isStale = !isLocked && (!!conflict || latest.updatedAt !== order.updatedAt)
  const blocker = isLocked || isStale || latest.editing?.isAllowed ? null : latest.editing?.blocker
  const canSave = state.isChanged && !isLocked && !isStale && !!latest.editing?.isAllowed

  const isDirty = !isDone && state.isChanged
  const guard = useLeaveGuard(isDirty, orderPath)

  const next = () => {
    if (!state.next() || !canSave) return
    const ready = state.prepare()
    if (ready) send(buildUpdatePayload(ready.values, { saved, address: ready.address }))
  }

  return (
    <OrderFormLayout
      title={`แก้ไข${orderName}`}
      navLabel="ขั้นตอนการแก้ไขออเดอร์"
      reviewTitle="ตรวจสอบ"
      state={state}
      isLocked={isLocked}
      netReceived={latest.money.netReceived}
      onCancel={() => guard.requestLeave(orderPath)}
      onNext={next}
      notice={
        <>
          {isStale && (
            <ConflictNotice
              // API เพิ่งปฏิเสธ ต้องสร้างใหม่เพื่อพาโฟกัสมา ส่วนที่รู้จากการโหลดเบื้องหลังต้องไม่แย่งโฟกัสจากช่องที่กำลังพิมพ์
              key={conflict ? "refused" : "changed"}
              shouldFocus={!!conflict}
              message={conflict ?? "มีคนแก้ไขหรือเปลี่ยนสถานะออเดอร์นี้หลังจากที่เปิดฟอร์ม จึงบันทึกไม่ได้"}
              isLoading={isReloading}
              onReload={() => {
                state.dismissUndo()
                void onReload()
              }}
            >
              {unknownCount > 0 && <p>อาจเป็นการบันทึกครั้งก่อนของคุณที่ไม่ได้รับคำตอบ</p>}
              <NewTabLink href={orderPath}>{`เปิดดู${orderName} ตอนนี้`}</NewTabLink>
            </ConflictNotice>
          )}
          {isCustomerReplaced(state.values, saved) && (
            <div
              role="status"
              className="mb-4 rounded-md border border-warning bg-warning-soft p-4 text-sm"
            >
              <p className="font-semibold text-warning">เปลี่ยนลูกค้าของออเดอร์นี้แล้ว</p>
              {willClearNotes(state.values, saved, latest.activities) && (
                <p>เมื่อบันทึก บันทึกภายในทั้งหมดของออเดอร์นี้จะถูกล้าง และเรียกคืนไม่ได้</p>
              )}
              <p>ตรวจข้อมูลแพ้อาหารและคำขอพิเศษอีกครั้ง เพราะยังเป็นข้อความเดิม</p>
            </div>
          )}
          {blocker && (
            <div
              role="status"
              className="mb-4 rounded-md border border-warning bg-warning-soft p-4 text-sm"
            >
              <p className="font-semibold text-warning">ตอนนี้บันทึกไม่ได้ สิ่งที่แก้ไว้ยังอยู่</p>
              <p>{blocker}</p>
            </div>
          )}
        </>
      }
      payment={
        <p className="rounded-md bg-muted p-3 text-sm">
          การแก้ไขไม่เปลี่ยนเงินที่รับแล้ว ถ้าต้องรับเพิ่มหรือคืนเงิน ให้บันทึกที่หน้าออเดอร์หลังบันทึกการแก้ไข
        </p>
      }
      unknownNotice={
        isUnknown && (
          <UnknownResultNotice
            title="ยังไม่รู้ว่าบันทึกการแก้ไขสำเร็จหรือไม่"
            isSending={isSending}
            attempts={unknownCount}
            onResend={resend}
            onEdit={unlock}
          >
            <p>กดส่งอีกครั้งเพื่อตรวจสอบ ถ้าครั้งก่อนสำเร็จแล้วจะไม่บันทึกซ้ำ</p>
            <p>ถ้าแก้ต่อและครั้งก่อนสำเร็จแล้ว ต้องโหลดข้อมูลล่าสุดแล้วแก้ส่วนที่เพิ่มอีกครั้ง</p>
          </UnknownResultNotice>
        )
      }
      submitButton={
        <div className="flex items-center gap-3">
          {!state.isChanged && <p className="text-sm text-muted-foreground">ยังไม่มีอะไรเปลี่ยน</p>}
          <Button disabled={!canSave} onClick={next}>
            {isSending ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}
          </Button>
        </div>
      }
    >
      <LeaveDialog
        open={guard.isAsking && !isDone}
        description={
          mayExist ? "การแก้ไขนี้อาจถูกบันทึกไปแล้ว ตรวจในหน้าออเดอร์ก่อนแก้อีกครั้ง" : "สิ่งที่แก้ไว้ในออเดอร์นี้จะหายไป"
        }
        onStay={guard.stay}
        onLeave={guard.leave}
      />
    </OrderFormLayout>
  )
}
