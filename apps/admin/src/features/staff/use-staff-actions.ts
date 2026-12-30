"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { useCan, useMe } from "@/hooks/use-me"
import { handleError } from "@/lib/handle-error"

import { getLockReason } from "./staff.access"
import type { StaffActions } from "./staff.columns"
import { ROLE_TEXT, STAFF } from "./staff.const"
import { useSetStaffRole, useSetStaffStatus } from "./staff.queries"
import type { StaffType } from "./staff.types"

type Dialog = {
  kind: "role" | "close"
  item: StaffType.ListItem
  /** เปลี่ยนทุกครั้งที่เปิด เพื่อล้างบทบาทที่เลือกค้างไว้ */
  key: number
}

/** เมนูท้ายแถว กล่องเปลี่ยนบทบาท และกล่องปิดบัญชี */
export function useStaffActions(rows: StaffType.ListItem[]) {
  const viewerId = useMe().data?.id
  const canManage = useCan(STAFF.feature, "manage")
  const setRole = useSetStaffRole()
  const setStatus = useSetStaffStatus()
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [open, setOpen] = useState(false)
  const [reopened, setReopened] = useState<{ id: string } | null>(null)

  useEffect(() => {
    // แถวหายได้เมื่อไม่ตรงกับตัวกรองสถานะแล้ว โฟกัสจึงหลุดไปที่ body
    if (reopened && document.activeElement === document.body) containerRef.current?.focus()
  }, [reopened])

  const { mutate: mutateRole, reset: resetRole } = setRole
  const { mutate: mutateStatus, reset: resetStatus } = setStatus

  const getReason = useCallback(
    (item: StaffType.ListItem) => getLockReason(item, { id: viewerId, canManage }),
    [viewerId, canManage],
  )

  // ต้องคงเดิมทุก render เพราะคอลัมน์สร้างจากค่านี้ ถ้าเปลี่ยน เมนูที่เปิดอยู่จะปิดเอง
  const actions = useMemo<StaffActions>(() => {
    const show = (kind: Dialog["kind"], item: StaffType.ListItem, trigger: HTMLElement | null) => {
      triggerRef.current = trigger
      resetRole()
      resetStatus()
      setDialog((previous) => ({ kind, item, key: (previous?.key ?? 0) + 1 }))
      setOpen(true)
    }

    return {
      getLockReason: getReason,
      onChangeRole: (item, trigger) => show("role", item, trigger),
      onClose: (item, trigger) => show("close", item, trigger),
      onReopen: (item) =>
        mutateStatus(
          { id: item.id, status: "ACTIVE" },
          {
            onSuccess: () => {
              toast.success(`เปิดบัญชี "${item.name}" แล้ว`)
              setReopened({ id: item.id })
            },
            onError: (error) => toast.error(handleError(error)),
          },
        ),
    }
  }, [getReason, mutateStatus, resetRole, resetStatus])

  const close = () => setOpen(false)

  // กำลังบันทึกหรือเพิ่งบันทึกเสร็จ ตารางมีค่าใหม่แล้ว ถ้าใช้ค่านั้นข้อความในกล่องจะเปลี่ยนก่อนปิด
  const isSaving = [setRole, setStatus].some(({ isPending, isSuccess }) => isPending || isSuccess)
  const item =
    dialog && ((!isSaving && rows.find((row) => row.id === dialog.item.id)) || dialog.item)
  // เสียสิทธิ์ หรือเหลือเป็นแอดมินคนสุดท้ายได้ระหว่างที่กล่องเปิดอยู่
  const lockReason = item && getReason(item)
  const error = setRole.error ?? setStatus.error

  const dialogProps = item && {
    open,
    error: error ? handleError(error) : (lockReason ?? undefined),
    isPending: setRole.isPending || setStatus.isPending,
    onClose: close,
    // แถวอาจหายไปแล้วเพราะไม่ตรงกับตัวกรอง
    getReturnFocus: () =>
      triggerRef.current?.isConnected ? triggerRef.current : containerRef.current,
  }

  const submitRole = (target: StaffType.ListItem, role: StaffType.Role) =>
    mutateRole(
      { id: target.id, role },
      {
        onSuccess: () => {
          toast.success(`เปลี่ยน "${target.name}" เป็น${ROLE_TEXT[role]}แล้ว`)
          close()
        },
      },
    )

  const submitClose = (target: StaffType.ListItem) =>
    mutateStatus(
      { id: target.id, status: "INACTIVE" },
      {
        onSuccess: () => {
          toast.success(`ปิดบัญชี "${target.name}" แล้ว`)
          close()
        },
      },
    )

  return {
    actions,
    containerRef,
    dialog: dialog && item && { kind: dialog.kind, key: dialog.key, item, isLocked: !!lockReason },
    dialogProps,
    submitRole,
    submitClose,
  }
}
