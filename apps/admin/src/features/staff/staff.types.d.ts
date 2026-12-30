import type { ListItemResponse, RolePermissionsResponse, RoleResponse } from "./staff.response"

export namespace StaffType {
  export type Role = RoleResponse
  export type ListItem = ListItemResponse
  export type RolePermissions = RolePermissionsResponse

  export interface ListParams {
    page?: number
    limit?: number
    search?: string
    role?: string
    status?: string
  }
}
