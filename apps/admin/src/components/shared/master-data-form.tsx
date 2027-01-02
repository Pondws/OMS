"use client"

import { useEffect, useRef, type ReactNode } from "react"
import type { UseMutationResult, UseQueryResult } from "@tanstack/react-query"
import { Save } from "lucide-react"
import { Controller, type FieldValues, type Path, type UseFormReturn } from "react-hook-form"
import { toast } from "sonner"

import { BackButton } from "@/components/shared/back-button"
import { CardBody } from "@/components/shared/card-body"
import { ConflictNotice } from "@/components/shared/conflict-notice"
import { ErrorState } from "@/components/shared/error-state"
import { FormPage } from "@/components/shared/form-page"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { LeaveDialog } from "@/components/shared/leave-dialog"
import { RecordNotFound } from "@/components/shared/record-not-found"
import { StatusSelect } from "@/components/shared/status-select"
import { ViewOnlyNotice } from "@/components/shared/view-only-notice"
import { Button } from "@/components/ui/button"
import { useLeaveGuard } from "@/hooks/use-leave-guard"
import { useListPath } from "@/hooks/use-list-path"
import { useCan } from "@/hooks/use-me"
import { useSendOnce } from "@/hooks/use-send-once"
import type { ModuleConfig } from "@/lib/define-module"
import {
  getFieldError,
  handleError,
  isConflictError,
  isNotFoundError,
  isReloadableConflict,
} from "@/lib/handle-error"
import type { Status } from "@/types/status-type"

type Props<TForm extends FieldValues> = {
  id?: string
  config: ModuleConfig
  detail: Pick<UseQueryResult<TForm>, "data" | "error" | "isFetching" | "refetch">
  save: Pick<
    UseMutationResult<unknown, Error, TForm>,
    "mutate" | "isPending" | "isSuccess" | "error" | "reset"
  >
  /** แต่ละโมดูลเรียก useForm เอง เพราะ schema และ field ต่างกัน */
  form: UseFormReturn<TForm>
  title: string
  /** ช่องที่ API บอกได้ว่าค่าซ้ำ จะแสดงข้อความที่ช่องนั้นแทน toast ต้องเป็นช่องที่ register ไว้ */
  conflictFields?: Path<TForm>[]
  isUploading?: boolean
  /** field ของโมดูล ยกเว้นสถานะที่อยู่บนหัวการ์ด แต่ละช่องต้องปิดเองเมื่อไม่มีสิทธิ์แก้ไข */
  children: ReactNode
}

/** โครงฟอร์มของข้อมูลหลัก เช่น หมวดหมู่ แท็ก: โหลด บันทึก ปุ่ม และสถานะ */
export function MasterDataForm<TForm extends FieldValues & { status: Status }>({
  id,
  config,
  detail: { data, error: loadError, isFetching, refetch },
  save: { mutate, isPending, isSuccess, error: saveError, reset: clearSaveError },
  form,
  title,
  conflictFields = [],
  isUploading = false,
  children,
}: Props<TForm>) {
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { isDirty },
  } = form

  const send = useSendOnce(mutate)
  const canEdit = useCan(config.feature, "edit")
  const actionText = config.text(id ? "update" : "create")
  const listPath = useListPath(config.path.list)
  const guard = useLeaveGuard(isDirty && !isSuccess, listPath)

  // แก้ไขได้เมื่อโหลดข้อมูลเดิมแล้วเท่านั้น ไม่งั้นค่าเริ่มต้นของฟอร์มจะไปทับข้อมูลเดิม
  const isReady = !id || !!data

  const hasConflict = !!id && isReloadableConflict(saveError)

  const loadedRef = useRef<TForm>(undefined)
  useEffect(() => {
    // ข้อมูลที่โหลดใหม่เบื้องหลังต้องไม่ทับสิ่งที่กำลังพิมพ์
    if (!data || isDirty || data === loadedRef.current) return
    loadedRef.current = data
    reset(data)
    clearSaveError()
  }, [data, isDirty, reset, clearSaveError])

  const loadLatest = async () => {
    const latest = await refetch()
    if (!latest.isSuccess) {
      toast.error(handleError(latest.error))
      return
    }
    loadedRef.current = latest.data
    reset(latest.data)
    clearSaveError()
  }

  const onSubmit = (values: TForm) => {
    if (!canEdit) return
    send(values, {
      onSuccess: () => {
        toast.success("บันทึกข้อมูลสำเร็จ")
        // รายการที่เพิ่งสร้างอาจไม่ตรงกับตัวกรองเดิม จึงกลับไปรายการแบบไม่กรอง
        guard.leaveSaved(id ? listPath : config.path.list)
      },
      onError: (error) => {
        for (const field of isConflictError(error) ? conflictFields : []) {
          const message = getFieldError(error, field)
          if (message) return setError(field, { message }, { shouldFocus: true })
        }
        if (!id || !isReloadableConflict(error)) toast.error(handleError(error))
      },
    })
  }

  // ไม่ซ่อนฟอร์มที่กรอกค้างไว้ เพราะผู้ใช้อาจยังต้องคัดลอกสิ่งที่พิมพ์
  if (isNotFoundError(loadError) && !isDirty) return <RecordNotFound config={config} />

  return (
    <FormPage
      title={actionText}
      actions={
        <>
          <BackButton onClick={() => guard.requestLeave(listPath)} />
          <Button
            type="submit"
            disabled={!canEdit || !isReady || !isDirty || isPending || isUploading}
            onClick={handleSubmit(onSubmit)}
          >
            <Save />
            {isUploading ? "กำลังอัปโหลดรูป..." : "บันทึก"}
          </Button>
        </>
      }
    >
      {!canEdit && <ViewOnlyNotice hasUnsaved={isDirty} />}

      {hasConflict && (
        <ConflictNotice
          message={handleError(saveError)}
          isLoading={isFetching}
          onReload={loadLatest}
        />
      )}

      <CardBody
        title={title}
        action={
          isReady && (
            <Controller
              control={control}
              name={"status" as Path<TForm>}
              render={({ field }) => (
                <StatusSelect value={field.value} disabled={!canEdit} onChange={field.onChange} />
              )}
            />
          )
        }
      >
        {isReady ? children : isFetching ? <FormSkeleton /> : <ErrorState onRetry={refetch} />}
      </CardBody>

      <LeaveDialog
        open={guard.isAsking && !isSuccess}
        description="สิ่งที่กรอกไว้จะหายไป"
        onStay={guard.stay}
        onLeave={guard.leave}
      />
    </FormPage>
  )
}
