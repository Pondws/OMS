import axios from "axios"

export const apiClient = axios.create({
  // ตัด / ท้ายออกก่อน ไม่งั้นได้ //api/v1 ซึ่ง API ตอบ 404
  baseURL: `${process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, "") ?? ""}/api/v1`,
  withCredentials: true,
  timeout: 15_000,
  // API อาจบันทึกไปแล้วแม้หน้าเว็บจะเลิกรอ
  timeoutErrorMessage: "หมดเวลารอ ข้อมูลอาจถูกบันทึกแล้ว กรุณาตรวจสอบก่อนลองใหม่",
  // ถ้าไม่เปิด axios จะใช้ ECONNABORTED ซึ่งซ้ำกับ request ที่ถูกยกเลิก
  transitional: { ...axios.defaults.transitional, clarifyTimeoutError: true },
})

// session หมดอายุ: โหลดหน้าใหม่ทั้งหน้าเพื่อล้างข้อมูลที่ cache ไว้ด้วย
apiClient.interceptors.response.use(undefined, (error) => {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    window.location.replace("/login")
  }
  return Promise.reject(error)
})
