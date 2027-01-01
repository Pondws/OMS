import { apiClient } from "@/lib/api-client"
import { toQueryParams } from "@/lib/list-sort"

import { customerResponse as response } from "./customer.response"
import type { AddressFormValues, CustomerFormValues } from "./customer.schema"
import type { CustomerType } from "./customer.types"

const PREFIX_CUSTOMER = "/customers"

const addressesPath = (customerId: string) => `${PREFIX_CUSTOMER}/${customerId}/addresses`

export const customerApi = {
  getAll: async (params: CustomerType.ListParams) => {
    const res = await apiClient.get(PREFIX_CUSTOMER, { params: toQueryParams(params) })
    return response.list.parse(res.data)
  },
  getById: async (id: string) => {
    const res = await apiClient.get(`${PREFIX_CUSTOMER}/${id}`)
    return response.detail.parse(res.data).data
  },
  create: async (body: CustomerFormValues) => {
    const res = await apiClient.post(PREFIX_CUSTOMER, body)
    return response.detail.parse(res.data).data
  },
  update: async (id: string, body: CustomerType.UpdateBody) => {
    const res = await apiClient.put(`${PREFIX_CUSTOMER}/${id}`, body)
    return response.detail.parse(res.data).data
  },
  getOpenMoney: async (id: string) => {
    const res = await apiClient.get(`${PREFIX_CUSTOMER}/${id}/open-money`)
    return response.openMoney.parse(res.data).data
  },
  deleteById: async ({ id, shownOrderIds }: CustomerType.DeleteBody) => {
    await apiClient.delete(`${PREFIX_CUSTOMER}/${id}`, { data: { shownOrderIds } })
  },
  createAddress: async (customerId: string, body: AddressFormValues) => {
    const res = await apiClient.post(addressesPath(customerId), body)
    return response.address.parse(res.data).data
  },
  updateAddress: async (customerId: string, addressId: string, body: AddressFormValues) => {
    const res = await apiClient.put(`${addressesPath(customerId)}/${addressId}`, body)
    return response.address.parse(res.data).data
  },
  setDefaultAddress: async (customerId: string, addressId: string) => {
    const res = await apiClient.patch(`${addressesPath(customerId)}/${addressId}/default`)
    return response.address.parse(res.data).data
  },
  deleteAddress: async (customerId: string, addressId: string) => {
    await apiClient.delete(`${addressesPath(customerId)}/${addressId}`)
  },
}
