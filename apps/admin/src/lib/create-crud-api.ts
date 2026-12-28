import { axios } from "@/lib/axios"
import { ListResponse, PaginationType } from "@/types/pagination-type"
import { GetSearchOptions } from "@/types/search-options-type"

type Option = { value: string; label: string }

/**
 * API พื้นฐานของข้อมูลที่มีแค่ รายการ ดู สร้าง แก้ไข ลบ และตัวเลือกสำหรับ autocomplete
 * โมดูลที่มี endpoint เพิ่มให้ spread ต่อเอง: `{ ...createCrudApi(...), reorder: ... }`
 */
export const createCrudApi = <TItem, TForm>(prefix: string) => ({
  getAll: async (params?: PaginationType): Promise<ListResponse<TItem>> => {
    const res = await axios.get(prefix, { params })
    return res.data
  },
  getByID: async (id: string): Promise<TItem> => {
    const res = await axios.get(`${prefix}/${id}`)
    return res.data.data
  },
  getOptions: async (query: GetSearchOptions): Promise<Option[]> => {
    const res = await axios.get(`${prefix}/options`, { params: query })
    return res.data.data
  },
  create: async (data: TForm): Promise<TItem> => {
    const res = await axios.post(prefix, data)
    return res.data.data
  },
  update: async (id: string, data: TForm): Promise<TItem> => {
    const res = await axios.put(`${prefix}/${id}`, data)
    return res.data.data
  },
  deleteByID: async (id: string): Promise<void> => {
    await axios.delete(`${prefix}/${id}`)
  },
})
