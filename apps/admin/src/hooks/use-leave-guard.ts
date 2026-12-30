"use client"

import { useRouter } from "next/navigation"
import { createContext, useContext, useEffect, useRef, useState, type RefObject } from "react"

import { getLeavePath } from "@/lib/leave-path"

const GUARD_KEY = "leaveGuard"
const BACK = Symbol("back")

const isGuardEntry = () => !!window.history.state?.[GUARD_KEY]

// Next.js เติม state ของตัวเองให้ ปุ่มย้อนกลับหลังจากนี้จึงไม่ทำให้หน้าโหลดใหม่
const pushGuardEntry = () => window.history.pushState({ [GUARD_KEY]: true }, "")

type AskBeforeLeave = (leave: () => void) => void

/** มีค่าเมื่อหน้าที่เปิดอยู่กรอกค้างไว้ ให้เมนูของ layout ที่อยู่นอกหน้าถามก่อนได้ */
export const LeaveGuardContext = createContext<RefObject<AskBeforeLeave | null> | null>(null)

/** สำหรับการออกจากหน้าที่ไม่ใช่ลิงก์และอยู่นอกหน้า เช่น ออกจากระบบ ไม่ได้กรอกค้างไว้ก็ทำทันที */
export function useAskBeforeLeave(): AskBeforeLeave {
  const askRef = useContext(LeaveGuardContext)
  return (leave) => {
    if (askRef?.current) askRef.current(leave)
    else leave()
  }
}

/**
 * ถามก่อนออกจากหน้าที่กรอกค้างไว้ ทั้งลิงก์ในระบบ ปุ่มย้อนกลับ การออกจากระบบ และการปิดหรือโหลดแท็บใหม่
 * ปุ่มย้อนกลับของเบราว์เซอร์ยกเลิกไม่ได้ จึงใส่ประวัติของหน้าเดิมซ้ำไว้หนึ่งชั้นให้ถอยมาถึงก่อน
 */
export function useLeaveGuard(isDirty: boolean, fallbackPath: string) {
  const router = useRouter()
  const [target, setTarget] = useState<string | typeof BACK | { leave: () => void } | null>(null)
  const askRef = useContext(LeaveGuardContext)
  const isDirtyRef = useRef(isDirty)
  const hasGuardRef = useRef(false)
  /** หน้าที่จะไปหลังบันทึก มีค่า = กำลังถอยชั้นที่ใส่ไว้ */
  const savedPathRef = useRef<string>(undefined)

  useEffect(() => {
    isDirtyRef.current = isDirty
    if (!isDirty) return
    if (!isGuardEntry()) pushGuardEntry()
    hasGuardRef.current = true

    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a") : null
      if (!link?.href) return
      const { href, target: linkTarget } = link
      const isDownload = link.hasAttribute("download")
      const path = getLeavePath({ href, target: linkTarget, isDownload }, event, location.href)
      if (!path) return
      event.preventDefault()
      setTarget(path)
    }

    window.addEventListener("beforeunload", onBeforeUnload)
    // ต้องได้ก่อน Link ซึ่งไม่เปลี่ยนหน้าเมื่อ event ถูก preventDefault แล้ว
    window.addEventListener("click", onClick, true)
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload)
      window.removeEventListener("click", onClick, true)
    }
  }, [isDirty])

  useEffect(() => {
    if (!isDirty || !askRef) return
    askRef.current = (leave) => setTarget({ leave })
    return () => {
      askRef.current = null
    }
  }, [isDirty, askRef])

  useEffect(() => {
    // โหลดหน้าใหม่แล้วชั้นที่ใส่ไว้ยังอยู่ในประวัติ
    if (isGuardEntry()) hasGuardRef.current = true
    const formPath = location.pathname + location.search

    const onPopState = (event: PopStateEvent) => {
      const savedPath = savedPathRef.current
      if (savedPath) {
        savedPathRef.current = undefined
        // Next.js อาจได้ popstate นี้ทีหลัง แล้วทิ้งการเปลี่ยนหน้าที่เริ่มไปก่อน
        setTimeout(() => router.replace(savedPath))
        return
      }
      // ไม่มี state คือลิงก์ # ในหน้าเดิม
      if (!event.state || isGuardEntry() || !hasGuardRef.current) return
      if (location.pathname + location.search !== formPath) return
      if (isDirtyRef.current) setTarget(BACK)
      else window.history.back()
    }
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [router])

  const stay = () => {
    if (target === BACK) pushGuardEntry()
    setTarget(null)
  }

  const leave = () => {
    setTarget(null)
    if (target === BACK) {
      // เปิดหน้านี้ในแท็บใหม่ จึงไม่มีหน้าก่อนหน้าให้ถอยไป
      if (window.history.length <= 2) router.replace(fallbackPath)
      else window.history.back()
    } else if (typeof target === "object") {
      target?.leave()
    } else {
      // แทนที่ชั้นที่ใส่ไว้ กดย้อนกลับจากหน้าถัดไปจะได้ไม่เจอหน้านี้สองครั้ง
      router.replace(target)
    }
  }

  /** สำหรับปุ่มของหน้าเอง */
  const requestLeave = (path: string) => {
    if (isDirty) setTarget(path)
    else router.push(path)
  }

  /** ไปหน้าถัดไปหลังบันทึกแล้ว โดยไม่เหลือฟอร์มนี้ไว้ให้กดย้อนกลับมาเจอ */
  const leaveSaved = (path: string) => {
    if (!isGuardEntry()) {
      router.replace(path)
      return
    }
    savedPathRef.current = path
    window.history.back()
  }

  return { isAsking: target !== null, stay, leave, requestLeave, leaveSaved }
}
