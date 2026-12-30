/** คืนผลเฉพาะของครั้งล่าสุด ครั้งก่อนหน้าได้ undefined แม้จะเสร็จทีหลังหรือไม่สำเร็จ */
export const latestOnly = () => {
  let latest = 0

  return async <T>(task: () => Promise<T>): Promise<{ value: T } | undefined> => {
    const current = ++latest
    try {
      const value = await task()
      return current === latest ? { value } : undefined
    } catch (error) {
      if (current === latest) throw error
    }
  }
}
