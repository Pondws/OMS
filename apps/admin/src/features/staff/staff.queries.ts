import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query"

import type { Status } from "@/types/status-type"

import { staffApi } from "./staff.api"
import { STAFF } from "./staff.const"
import type { StaffType } from "./staff.types"

export const staffQueries = {
  list: (params: StaffType.ListParams) =>
    queryOptions({
      queryKey: STAFF.queryKey.list(params),
      queryFn: () => staffApi.getAll(params),
    }),
}

function useStaffMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<void>) {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: STAFF.queryKey.lists })

  return useMutation({
    mutationFn,
    onSuccess: refresh,
    // ข้อมูลในตารางอาจเก่า หรือ API อาจทำไปแล้วแม้จะหมดเวลา
    onError: () => {
      void refresh()
    },
  })
}

export const useSetStaffRole = () =>
  useStaffMutation(({ id, role }: { id: string; role: StaffType.Role }) =>
    staffApi.updateRole(id, role),
  )

export const useSetStaffStatus = () =>
  useStaffMutation(({ id, status }: { id: string; status: Status }) =>
    staffApi.updateStatus(id, status),
  )
