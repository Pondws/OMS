import {
  mutationOptions,
  queryOptions,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"

import { isNotFoundError, isResultUnknown } from "@/lib/handle-error"
import { ORDER_KEY } from "@/lib/order-query-key"

import { customerApi } from "./customer.api"
import { CUSTOMER } from "./customer.const"
import { getOpenMoneyFromError } from "./customer.open-money"
import type { AddressFormValues, CustomerFormValues } from "./customer.schema"
import type { CustomerType } from "./customer.types"

export const customerQueries = {
  list: (params: CustomerType.ListParams) =>
    queryOptions({
      queryKey: CUSTOMER.queryKey.list(params),
      queryFn: () => customerApi.getAll(params),
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: CUSTOMER.queryKey.detail(id),
      queryFn: () => customerApi.getById(id),
    }),
  /** แยก key จากรายการ เพราะบันทึกแล้วรายการโหลดใหม่ ฟอร์มจะเตือนว่าเบอร์ซ้ำกับคนที่เพิ่งบันทึกเอง */
  byPhone: (phone: string) =>
    queryOptions({
      queryKey: [...CUSTOMER.queryKey.all, "phone", phone] as const,
      queryFn: async () => {
        const { data } = await customerApi.getAll({ search: phone, limit: 10 })
        // API ค้นแบบมีเลขนี้อยู่ในเบอร์
        return data.find((customer) => customer.phone === phone) ?? null
      },
    }),
  /** ออเดอร์ที่ยังมีเงินค้าง โหลดเฉพาะตอนเปิดกล่องลบ */
  openMoney: (id: string) =>
    queryOptions({
      queryKey: [...CUSTOMER.queryKey.all, "openMoney", id] as const,
      queryFn: () => customerApi.getOpenMoney(id),
    }),
}

export function useSaveCustomer() {
  const queryClient = useQueryClient()
  const refreshLists = () => queryClient.invalidateQueries({ queryKey: CUSTOMER.queryKey.lists })

  return useMutation({
    mutationFn: ({
      values,
      customer,
    }: {
      values: CustomerFormValues
      customer?: Pick<CustomerType.Detail, "id" | "updatedAt">
    }) =>
      customer
        ? customerApi.update(customer.id, { ...values, updatedAt: customer.updatedAt })
        : customerApi.create(values),
    onSuccess: (saved) => {
      queryClient.setQueryData(customerQueries.detail(saved.id).queryKey, saved)
      void refreshLists()
    },
    // API อาจบันทึกไปแล้วแม้จะหมดเวลา
    onError: () => {
      void refreshLists()
    },
  })
}

export const deleteCustomerMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: customerApi.deleteById,
    onSuccess: (_data, { id }) => {
      // ลบออก ไม่ใช่แค่โหลดใหม่ เพราะระหว่างโหลดจะยังเห็นชื่อ เบอร์ และที่อยู่ที่ลบไปแล้ว
      queryClient.removeQueries({ queryKey: [ORDER_KEY] })
      // หน้ารายละเอียดยังเปิดอยู่จนกว่าจะเปลี่ยนหน้า ถ้าโหลดใหม่ตอนนี้จะได้ 404
      void queryClient.invalidateQueries({
        queryKey: CUSTOMER.queryKey.detail(id),
        refetchType: "none",
      })
      return queryClient.invalidateQueries({ queryKey: CUSTOMER.queryKey.lists })
    },
    onError: (error, { id }) => {
      const openMoney = getOpenMoneyFromError(error)
      if (openMoney) queryClient.setQueryData(customerQueries.openMoney(id).queryKey, openMoney)
      // อาจลบไปแล้ว ใช้ reset เพราะประวัติออเดอร์ในหน้าลูกค้ายังเปิดอยู่และต้องโหลดใหม่
      if (isResultUnknown(error) || isNotFoundError(error)) {
        void queryClient.resetQueries({ queryKey: [ORDER_KEY] })
      }
      void queryClient.invalidateQueries({ queryKey: CUSTOMER.queryKey.detail(id) })
    },
  })

export const useDeleteCustomer = () => useMutation(deleteCustomerMutation(useQueryClient()))

function useAddressMutation<TVariables, TData>(
  customerId: string,
  mutationFn: (variables: TVariables) => Promise<TData>,
) {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: CUSTOMER.queryKey.detail(customerId) })

  return useMutation({
    mutationFn,
    onSuccess: refresh,
    // ที่อยู่อาจถูกลบไปแล้ว หรือ API อาจทำไปแล้วแม้จะหมดเวลา
    onError: () => {
      void refresh()
    },
  })
}

export const useSaveAddress = (customerId: string) =>
  useAddressMutation(
    customerId,
    ({ values, addressId }: { values: AddressFormValues; addressId?: string }) =>
      addressId
        ? customerApi.updateAddress(customerId, addressId, values)
        : customerApi.createAddress(customerId, values),
  )

export const useSetDefaultAddress = (customerId: string) =>
  useAddressMutation(customerId, (addressId: string) =>
    customerApi.setDefaultAddress(customerId, addressId),
  )

export const useDeleteAddress = (customerId: string) =>
  useAddressMutation(customerId, (addressId: string) =>
    customerApi.deleteAddress(customerId, addressId),
  )
