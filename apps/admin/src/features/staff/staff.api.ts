import { apiClient } from "@/lib/api-client"
import { toQueryParams } from "@/lib/list-sort"
import type { Status } from "@/types/status-type"

import { staffListResponse } from "./staff.response"
import type { StaffType } from "./staff.types"

const PREFIX_STAFF = "/staff"

export const staffApi = {
  getAll: async (params: StaffType.ListParams) => {
    const res = await apiClient.get(PREFIX_STAFF, { params: toQueryParams(params) })
    return staffListResponse.parse(res.data)
  },
  updateRole: async (id: string, role: StaffType.Role) => {
    await apiClient.patch(`${PREFIX_STAFF}/${id}/role`, { role })
  },
  updateStatus: async (id: string, status: Status) => {
    await apiClient.patch(`${PREFIX_STAFF}/${id}/status`, { status })
  },
}
