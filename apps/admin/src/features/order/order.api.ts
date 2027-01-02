import { apiClient } from "@/lib/api-client"
import { toQueryParams } from "@/lib/list-sort"
import { postImages } from "@/lib/upload-image-api"

import { orderResponse as response } from "./order.response"
import type { OrderType } from "./order.types"

const PREFIX_ORDER = "/orders"

export const orderApi = {
  getAll: async (params: OrderType.ListParams) => {
    const res = await apiClient.get(PREFIX_ORDER, { params: toQueryParams(params) })
    return response.list.parse(res.data)
  },
  getCounts: async () => {
    const res = await apiClient.get(`${PREFIX_ORDER}/counts`)
    return response.counts.parse(res.data).data
  },
  getById: async (id: string) => {
    const res = await apiClient.get(`${PREFIX_ORDER}/${id}`)
    return response.detail.parse(res.data).data
  },
  /** คำขอที่มี requestId เดิมได้ออเดอร์เดิมกลับมา (isNew เป็น false) โดย API ไม่ดูว่าเนื้อหาต่างจากเดิมหรือไม่ */
  create: async (body: OrderType.CreateBody) => {
    const res = await apiClient.post(PREFIX_ORDER, body)
    return { ...response.created.parse(res.data).data, isNew: res.status === 201 }
  },
  /** ส่งเนื้อหาเดิมซ้ำได้ ถ้าครั้งก่อนสำเร็จแล้วได้เวอร์ชันตอนนี้กลับมาโดยไม่เขียนซ้ำ */
  update: async (id: string, body: OrderType.UpdateBody) => {
    const res = await apiClient.put(`${PREFIX_ORDER}/${id}`, body)
    return response.changed.parse(res.data).data
  },
  getSellableSkus: async (params: OrderType.SearchParams) => {
    const res = await apiClient.get(`${PREFIX_ORDER}/sellable-skus`, { params })
    return response.sellableSkus.parse(res.data).data
  },
  getSellableSets: async (params: OrderType.SearchParams) => {
    const res = await apiClient.get(`${PREFIX_ORDER}/sellable-sets`, { params })
    return response.sellableSets.parse(res.data).data
  },
  /** เซ็ตล่าสุด ขายไม่ได้แล้วตอบ 404 */
  getSellableSet: async (id: string) => {
    const res = await apiClient.get(`${PREFIX_ORDER}/sellable-sets/${id}`)
    return response.sellableSet.parse(res.data).data
  },
  /** คืนตามลำดับไฟล์ */
  uploadReferences: async (files: File[]) =>
    response.files.parse(await postImages("/order-files", "references", files)).data,
  /** ส่งเนื้อหาเดิมซ้ำได้ ถ้าครั้งก่อนสำเร็จแล้วได้สถานะตอนนี้กลับมาโดยไม่เปลี่ยนอะไรอีก */
  changeStatus: async (id: string, body: OrderType.StatusBody) => {
    const res = await apiClient.post(`${PREFIX_ORDER}/${id}/status`, body)
    return response.changed.parse(res.data).data
  },
  /** ส่งเนื้อหาเดิมซ้ำได้ ถ้าครั้งก่อนสำเร็จแล้วได้นัดตอนนี้กลับมาโดยไม่เลื่อนอีก */
  reschedule: async (id: string, body: OrderType.RescheduleBody) => {
    const res = await apiClient.post(`${PREFIX_ORDER}/${id}/reschedule`, body)
    return response.rescheduled.parse(res.data).data
  },
  addNote: async (id: string, body: OrderType.NoteBody) => {
    const res = await apiClient.post(`${PREFIX_ORDER}/${id}/notes`, body)
    return response.activity.parse(res.data).data
  },
  /** ส่งซ้ำได้ ถ้าครั้งก่อนสำเร็จแล้วก็ยังตอบว่าสำเร็จ */
  erasePersonalData: async (id: string, body: OrderType.EraseBody) => {
    await apiClient.delete(`${PREFIX_ORDER}/${id}/personal-data`, { data: body })
  },
}
