export type AttemptState<TBody> = {
  /** unknown = อาจบันทึกไปแล้ว ต้องส่ง `body` เดิมจนกว่าจะรู้ผล */
  status: "idle" | "sending" | "unknown" | "saved"
  /** ใช้ค่าเดียวจนกว่าจะรู้ผลแน่นอน ส่งกี่ครั้งก็ได้รายการเดียว ค่าว่าง = ยังไม่เคยเปิดกล่อง */
  requestId: string
  body: TBody | null
  isResend: boolean
  /** เหตุผลที่ API ปฏิเสธครั้งล่าสุด */
  error: unknown
}

export type AttemptEvent<TBody> =
  | { type: "open"; newRequestId: string }
  | { type: "send"; body: TBody }
  | { type: "resend" }
  | { type: "saved" }
  | { type: "failed"; error: unknown; isUnknown: boolean }

export const NO_ATTEMPT: AttemptState<never> = {
  status: "idle",
  requestId: "",
  body: null,
  isResend: false,
  error: null,
}

export const isUnresolved = ({ status }: Pick<AttemptState<unknown>, "status">) =>
  status === "sending" || status === "unknown"

/** เนื้อหาที่อาจบันทึกไปแล้ว รวมช่วงที่กำลังส่งซ้ำ */
export const getUnknownBody = <TBody>({ status, isResend, body }: AttemptState<TBody>) =>
  status === "unknown" || (status === "sending" && isResend) ? body : null

/** คืน state เดิมเมื่อเหตุการณ์นั้นทำไม่ได้ ผู้เรียกใช้ดูว่าต้องส่งคำขอจริงหรือไม่ */
export const reduceAttempt = <TBody>(
  state: AttemptState<TBody>,
  event: AttemptEvent<TBody>,
): AttemptState<TBody> => {
  switch (event.type) {
    case "open":
      return isUnresolved(state) ? state : { ...NO_ATTEMPT, requestId: event.newRequestId }
    case "send":
      return state.status === "idle"
        ? { ...state, status: "sending", body: event.body, isResend: false, error: null }
        : state
    case "resend":
      return state.status === "unknown"
        ? { ...state, status: "sending", isResend: true, error: null }
        : state
    case "saved":
      return { ...state, status: "saved", error: null }
    case "failed":
      if (event.isUnknown) return { ...state, status: "unknown", isResend: false, error: null }
      // ปฏิเสธการส่งซ้ำ เช่น เพิ่งเสียสิทธิ์ ไม่ได้บอกว่าครั้งแรกไม่ถูกบันทึก
      return state.isResend
        ? { ...state, status: "unknown", isResend: false, error: event.error }
        : { ...state, status: "idle", body: null, error: event.error }
  }
}
