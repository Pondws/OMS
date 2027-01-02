export type NoteRequest = { requestId: string; note: string }

/** `previous` คือคำขอล่าสุดที่ยังไม่สำเร็จ ซึ่ง API อาจบันทึกไปแล้ว ส่งข้อความเดิมซ้ำจึงต้องใช้ requestId เดิม */
export const getNoteRequest = (previous: NoteRequest | null, note: string): NoteRequest =>
  previous?.note === note ? previous : { requestId: crypto.randomUUID(), note }
