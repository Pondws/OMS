import { MODULE_PAGES } from "./module-pages"
import { removeStoredByPrefix, tryStorage } from "./session-storage"

const PREFIX = "list-query:"
const LIST_PATHS = new Set<string>(Object.values(MODULE_PAGES).map(({ path }) => path))

/** แยกตามผู้ใช้ เพราะ session หมดอายุแล้วคนอื่นอาจล็อกอินต่อในแท็บเดิม */
const getKey = (userId: string, path: string) => `${PREFIX}${userId}:${path}`

/** `query` ว่างคือล้างตัวกรองแล้ว จึงลบค่าที่จำไว้ */
export const saveListQuery = (userId: string | undefined, path: string, query: string) => {
  if (!userId || !LIST_PATHS.has(path)) return
  const key = getKey(userId, path)
  tryStorage(() => (query ? sessionStorage.setItem(key, query) : sessionStorage.removeItem(key)))
}

/** path ของรายการพร้อมตัวกรอง การเรียง และเลขหน้าที่เปิดไว้ล่าสุดในแท็บนี้ */
export const getListPath = (userId: string | undefined, path: string) => {
  const query = userId && tryStorage(() => sessionStorage.getItem(getKey(userId, path)))
  return query ? `${path}?${query}` : path
}

export const clearListQueries = () => removeStoredByPrefix(PREFIX)
