"use client"

import { useRouter } from "next/navigation"
import { useCallback, useMemo, useRef, useState } from "react"
import { useQueryClient, type UseMutationResult } from "@tanstack/react-query"
import { toast } from "sonner"

import type { ModuleConfig } from "@/lib/define-module"
import { getDeleteDialogText } from "@/lib/delete-dialog-text"
import { handleError } from "@/lib/handle-error"
import type { Status } from "@/types/status-type"

type Item = { id: string; name: string; status: Status; productCount: number; childCount?: number }

export type RowActions = {
  onEdit: (item: Item) => void
  onToggleStatus: (item: Item) => void
  onDelete: (item: Item, trigger: HTMLElement | null) => void
}

type Options = {
  config: ModuleConfig
  rows: Item[]
  /** ลบได้แม้มีสินค้าใช้อยู่ โดยรายการจะหลุดจากสินค้า */
  canDetach: boolean
  setStatus: UseMutationResult<unknown, Error, { id: string; status: Status }>
  remove: UseMutationResult<unknown, Error, { id: string; detach: boolean }>
}

/** เมนูท้ายแถวและกล่องยืนยันลบของตารางข้อมูลหลัก */
export function useRowActions({ config, rows, canDetach, setStatus, remove }: Options) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const [target, setTarget] = useState<Item | null>(null)
  const [open, setOpen] = useState(false)

  const { mutate: mutateStatus, reset: resetStatus } = setStatus
  const { mutate: mutateRemove, reset: resetRemove } = remove

  const changeStatus = useCallback(
    (item: Item, status: Status, onSuccess?: () => void) =>
      mutateStatus(
        { id: item.id, status },
        {
          onSuccess: () => {
            toast.success(`${status === "ACTIVE" ? "เปิด" : "ปิด"}ใช้งาน "${item.name}" แล้ว`)
            onSuccess?.()
          },
          onError: (error) => toast.error(handleError(error)),
        },
      ),
    [mutateStatus],
  )

  // ต้องคงเดิมทุก render เพราะคอลัมน์สร้างจากค่านี้ ถ้าเปลี่ยน เมนูที่เปิดอยู่จะปิดเอง
  const actions = useMemo<RowActions>(
    () => ({
      onEdit: (item) => router.push(config.path.edit(item.id)),
      onToggleStatus: (item) =>
        changeStatus(item, item.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"),
      onDelete: (item, trigger) => {
        triggerRef.current = trigger
        resetStatus()
        resetRemove()
        setTarget(item)
        setOpen(true)
        // จำนวนสินค้าในตารางอาจเก่า
        void queryClient.invalidateQueries({ queryKey: config.queryKey.lists })
      },
    }),
    [router, config, changeStatus, resetStatus, resetRemove, queryClient],
  )

  const item = target && (rows.find((row) => row.id === target.id) ?? target)
  const close = () => setOpen(false)

  const error = remove.error
  const canDeactivate =
    item?.status === "ACTIVE" && (item.productCount > 0 || !!item.childCount || !!error)

  const dialogProps = item && {
    ...getDeleteDialogText(config, item, canDetach),
    open,
    error: error ? handleError(error) : undefined,
    isPending: remove.isPending || setStatus.isPending,
    onDelete: () =>
      mutateRemove(
        { id: item.id, detach: item.productCount > 0 },
        {
          onSuccess: () => {
            toast.success(`ลบ "${item.name}" แล้ว`)
            close()
          },
        },
      ),
    onDeactivate: canDeactivate ? () => changeStatus(item, "INACTIVE", close) : undefined,
    onClose: close,
    // ลบแล้วปุ่มเดิมอาจหายไปพร้อมแถว
    getReturnFocus: () =>
      triggerRef.current?.isConnected ? triggerRef.current : containerRef.current,
  }

  return { actions, item, dialogProps, containerRef }
}
