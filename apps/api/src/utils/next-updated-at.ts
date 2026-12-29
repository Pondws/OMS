/** ต้องมากกว่าค่าเดิมเสมอ แม้นาฬิกาแต่ละเครื่องไม่ตรงกัน ไม่งั้นตรวจไม่พบว่ามีคนแก้ไปแล้ว */
export const nextUpdatedAt = (current: Date) =>
  new Date(Math.max(Date.now(), current.getTime() + 1))
