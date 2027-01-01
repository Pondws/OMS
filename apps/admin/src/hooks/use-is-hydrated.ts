import { useSyncExternalStore } from "react"

const subscribe = () => () => {}

/** `false` ใน HTML จากเซิร์ฟเวอร์ จนกว่า JavaScript ของหน้าจะพร้อมรับ event */
export const useIsHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
