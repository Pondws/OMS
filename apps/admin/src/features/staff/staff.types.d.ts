import type { SortParams } from "@/lib/list-sort"

import type { STAFF_SORTS } from "./staff.const"
import type { ListItemResponse, RolePermissionsResponse, RoleResponse } from "./staff.response"

export namespace StaffType {
  export type Role = RoleResponse
  export type ListItem = ListItemResponse
  export type RolePermissions = RolePermissionsResponse

  export interface ListParams extends SortParams<(typeof STAFF_SORTS)[number]> {
    page?: number
    limit?: number
    search?: string
    role?: string
    status?: string
  }
}
