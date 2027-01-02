/** เบราว์เซอร์บางตัวห้ามใช้ sessionStorage ต้องไม่ทำให้งานที่ทำอยู่พัง */
export const tryStorage = <T>(action: () => T): T | null => {
  try {
    return action()
  } catch {
    return null
  }
}

export const removeStoredByPrefix = (prefix: string) =>
  void tryStorage(() => {
    // เก็บชื่อให้ครบก่อนลบ เพราะลำดับของ key เลื่อนทุกครั้งที่ลบ
    const keys = Array.from({ length: sessionStorage.length }, (_, index) =>
      sessionStorage.key(index),
    )
    for (const key of keys) {
      if (key?.startsWith(prefix)) sessionStorage.removeItem(key)
    }
  })
