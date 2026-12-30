"use client"

import { useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useQueryClient, type UseMutationResult } from "@tanstack/react-query"
import { toast } from "sonner"

import { useCan } from "@/hooks/use-me"
import type { ModuleConfig } from "@/lib/define-module"
import { getDeleteDialogText } from "@/lib/delete-dialog-text"
import { handleError } from "@/lib/handle-error"
import { STATUS_TEXT } from "@/lib/options"
import { NO_DELETE_TEXT } from "@/lib/permissions"
import type { Status } from "@/types/status-type"

type Item = { id: string } & Parameters<typeof getDeleteDialogText>[1]

export type RowActions = {
  canEdit: boolean
  canDelete: boolean
  onEdit: (item: Item) => void
  onToggleStatus: (item: Item) => void
  onDelete: (item: Item, trigger: HTMLElement | null) => void
}

type Options = {
  config: ModuleConfig
  rows: Item[]
  /** ลบได้แม้มีสินค้าใช้อยู่ โดยรายการจะหลุดจากสินค้า */
  canDetach: boolean
  /** ชื่อของแต่ละสถานะ เช่น สินค้าใช้ "เปิดขาย" */
  statusText?: Record<Status, string>
  setStatus: UseMutationResult<unknown, Error, { id: string; status: Status }>
  remove: UseMutationResult<unknown, Error, { id: string; detach: boolean }>
}

/** เมนูท้ายแถวและกล่องยืนยันลบของตารางข้อมูลหลัก */
export function useRowActions({
  config,
  rows,
  canDetach,
  statusText = STATUS_TEXT,
  setStatus,
  remove,
}: Options) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const canEdit = useCan(config.feature, "edit")
  const canDelete = useCan(config.feature, "manage")
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const [target, setTarget] = useState<Item | null>(null)
  const [open, setOpen] = useState(false)
  const [toggled, setToggled] = useState<{ id: string } | null>(null)

  useEffect(() => {
    // แถวหายได้เมื่อไม่ตรงกับตัวกรองสถานะแล้ว หรือไปอยู่หน้าอื่น โฟกัสจึงหลุดไปที่ body
    if (toggled && document.activeElement === document.body) containerRef.current?.focus()
  }, [toggled])

  const { mutate: mutateStatus, reset: resetStatus } = setStatus
  const { mutate: mutateRemove, reset: resetRemove } = remove

  const changeStatus = useCallback(
    (item: Item, status: Status, onSuccess?: () => void) =>
      mutateStatus(
        { id: item.id, status },
        {
          onSuccess: () => {
            toast.success(`${statusText[status]} "${item.name}" แล้ว`)
            onSuccess?.()
          },
          onError: (error) => toast.error(handleError(error)),
        },
      ),
    [mutateStatus, statusText],
  )

  // ต้องคงเดิมทุก render เพราะคอลัมน์สร้างจากค่านี้ ถ้าเปลี่ยน เมนูที่เปิดอยู่จะปิดเอง
  const actions = useMemo<RowActions>(
    () => ({
      canEdit,
      canDelete,
      onEdit: (item) => router.push(config.path.edit(item.id)),
      onToggleStatus: (item) =>
        changeStatus(item, item.status === "ACTIVE" ? "INACTIVE" : "ACTIVE", () =>
          setToggled({ id: item.id }),
        ),
      onDelete: (item, trigger) => {
        triggerRef.current = trigger
        resetStatus()
        resetRemove()
        setTarget(item)
        setOpen(true)
        // จำนวนในตารางที่กล่องใช้อาจเก่า
        void queryClient.invalidateQueries({ queryKey: config.queryKey.lists })
      },
    }),
    [canEdit, canDelete, router, config, changeStatus, resetStatus, resetRemove, queryClient],
  )

  const item = target && (rows.find((row) => row.id === target.id) ?? target)
  const close = () => setOpen(false)

  const error = remove.error
  const canDeactivate =
    canEdit &&
    item?.status === "ACTIVE" &&
    (item.productCount !== 0 || !!item.childCount || !!error)

  const dialogProps = item && {
    ...getDeleteDialogText(config, item, canDetach),
    open,
    error: error ? handleError(error) : canDelete ? undefined : NO_DELETE_TEXT,
    isPending: remove.isPending || setStatus.isPending,
    // เสียสิทธิ์ได้ระหว่างที่กล่องเปิดอยู่
    deleteDisabled: !canDelete,
    onDelete: () =>
      mutateRemove(
        { id: item.id, detach: !!item.productCount },
        {
          onSuccess: () => {
            toast.success(`ลบ "${item.name}" แล้ว`)
            close()
          },
        },
      ),
    onDeactivate: canDeactivate ? () => changeStatus(item, "INACTIVE", close) : undefined,
    deactivateText: `${statusText.INACTIVE}แทน`,
    onClose: close,
    // ลบแล้วปุ่มเดิมอาจหายไปพร้อมแถว
    getReturnFocus: () =>
      triggerRef.current?.isConnected ? triggerRef.current : containerRef.current,
  }

  return { actions, item, dialogProps, containerRef }
}
