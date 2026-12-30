import { signed } from "./check-quantity"

export function MovementDelta({ delta }: { delta: number }) {
  return (
    <span className={delta > 0 ? "font-semibold text-success" : "font-semibold text-error"}>
      {signed(delta)}
    </span>
  )
}
