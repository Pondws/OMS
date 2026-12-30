"use client"

import { useMemo } from "react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { DeleteDialog } from "@/components/shared/delete-dialog"
import { useListQuery } from "@/hooks/use-list-query"

import { ChangeRoleDialog } from "./change-role-dialog"
import { StaffFilters } from "./staff-filters"
import { staffColumns } from "./staff.columns"
import { ignoreUnknownFilters, STAFF, STAFF_SORTS } from "./staff.const"
import { staffQueries } from "./staff.queries"
import { useStaffActions } from "./use-staff-actions"

const defaultValues = { page: 1, limit: 10, search: "", role: "", status: "" }

// ห้ามห่อด้วย memo เพราะ React จะสร้างตารางใหม่ทุกครั้งที่ Next.js ส่งหน้าใหม่ แถวเดิมจึงหาย
export function StaffTable() {
  const { values, setFilters, response, tableProps } = useListQuery({
    defaultValues,
    query: staffQueries.list,
    sortKeys: STAFF_SORTS,
    keepPrevious: true,
    normalize: ignoreUnknownFilters,
  })
  const { actions, containerRef, dialog, dialogProps, submitRole, submitClose } = useStaffActions(
    tableProps.data,
  )
  const columns = useMemo(() => staffColumns(actions), [actions])

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="flex h-full flex-col overflow-hidden p-4 outline-none"
    >
      <Header
        title={STAFF.name}
        filterBox={<StaffFilters values={values} onChange={setFilters} />}
      />

      <DataTable
        columns={columns}
        {...tableProps}
        getRowId={(row) => row.id}
        emptyTitle={`ยังไม่มี${STAFF.name}คนอื่น`}
      />

      {dialog?.kind === "role" && dialogProps && response && (
        <ChangeRoleDialog
          key={dialog.key}
          {...dialogProps}
          item={dialog.item}
          rolePermissions={response.rolePermissions}
          isLocked={dialog.isLocked}
          onSubmit={(role) => submitRole(dialog.item, role)}
        />
      )}
      {dialog?.kind === "close" && dialogProps && (
        <DeleteDialog
          {...dialogProps}
          title={`ปิดบัญชี "${dialog.item.name}"?`}
          description="บัญชีนี้จะออกจากระบบทุกเครื่องทันที และเข้าสู่ระบบไม่ได้จนกว่าจะเปิดบัญชีอีกครั้ง ข้อมูลที่เคยทำไว้ยังอยู่"
          deleteText="ปิดบัญชี"
          deleteDisabled={dialog.isLocked}
          onDelete={() => submitClose(dialog.item)}
        />
      )}
    </div>
  )
}
