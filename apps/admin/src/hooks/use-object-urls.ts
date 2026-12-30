"use client"

import { useCallback, useEffect, useRef } from "react"

/** ลิงก์ของไฟล์ในเครื่องสำหรับแสดงรูป ใช้ได้จนกว่า component ที่เรียกจะหายไป */
export function useObjectUrls() {
  const urlsRef = useRef<string[]>([])

  useEffect(
    () => () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url))
      urlsRef.current = []
    },
    [],
  )

  return useCallback((file: File) => {
    const url = URL.createObjectURL(file)
    urlsRef.current.push(url)
    return url
  }, [])
}
