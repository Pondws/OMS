import type { ScheduleResponse, StopResponse } from "./schedule.response"

export namespace ScheduleType {
  export type Stop = StopResponse
  export type Schedule = ScheduleResponse

  export type Params = {
    /** YYYY-MM-DD ตามเวลาไทย */
    day: string
  }
}
