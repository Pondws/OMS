/**
 * ให้ Esc ปิดชั้นบนสุดอย่างเดียว ใช้กับชั้นที่ไม่ได้สร้างด้วย Base UI ซึ่งแผงข้างใต้ไม่รู้จัก
 * ต้องดักที่ window ตั้งแต่ขา capture เพราะ Base UI ฟังที่ document และโฟกัสอาจไม่ได้อยู่ในชั้นบนสุด
 */
export const closeOnEscapeFirst = (target: EventTarget, close: () => void) => {
  const onKeyDown = (event: Event) => {
    if ((event as KeyboardEvent).key !== "Escape") return
    event.preventDefault()
    event.stopImmediatePropagation()
    close()
  }
  target.addEventListener("keydown", onKeyDown, true)
  return () => target.removeEventListener("keydown", onKeyDown, true)
}
