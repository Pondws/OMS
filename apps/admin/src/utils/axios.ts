import axios from "axios"

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BACKEND_URL,
  withCredentials: true,
})

// session หมดอายุ: โหลดหน้าใหม่ทั้งหน้าเพื่อล้างข้อมูลที่ cache ไว้ด้วย
api.interceptors.response.use(undefined, (error) => {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    window.location.replace("/login")
  }
  return Promise.reject(error)
})

export { api as axios }
