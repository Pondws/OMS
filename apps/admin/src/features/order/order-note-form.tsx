"use client"

import { useRef } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import { TextareaField } from "@/components/shared/textarea-field"
import { Button } from "@/components/ui/button"
import { useCan } from "@/hooks/use-me"
import { handleError } from "@/lib/handle-error"
import { VIEW_ONLY_TEXT } from "@/lib/permissions"

import { getNoteRequest, type NoteRequest } from "./order-note-request"
import { MAX_NOTE_LENGTH, ORDER } from "./order.const"
import { useAddOrderNote } from "./order.queries"
import { orderNoteSchema, type OrderNoteValues } from "./order.schema"

export function OrderNoteForm({
  orderId,
  customerId,
}: {
  orderId: string
  customerId: string | null
}) {
  const canEdit = useCan(ORDER.feature, "edit")
  const addNote = useAddOrderNote(orderId)
  const unsavedRef = useRef<NoteRequest | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OrderNoteValues>({
    resolver: zodResolver(orderNoteSchema),
    defaultValues: { note: "" },
  })

  const addOrResend = ({ note }: OrderNoteValues) => {
    if (!canEdit || addNote.isPending) return
    const request = getNoteRequest(unsavedRef.current, note)
    unsavedRef.current = request
    addNote.mutate(
      { ...request, customerId },
      {
        onSuccess: () => {
          unsavedRef.current = null
          reset()
        },
      },
    )
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(addOrResend)(event)}
      className="space-y-2"
      noValidate
    >
      <TextareaField
        {...register("note")}
        label="บันทึกภายใน"
        maxLength={MAX_NOTE_LENGTH}
        rows={2}
        placeholder="เห็นเฉพาะพนักงาน ลูกค้าไม่เห็น"
        // บันทึกสำเร็จแล้วช่องจะถูกล้าง ข้อความที่พิมพ์ต่อระหว่างรอจึงต้องไม่มี
        readOnly={!canEdit || addNote.isPending}
        error={errors.note?.message}
      />
      {addNote.isError && (
        <p role="alert" className="text-sm text-destructive">
          {handleError(addNote.error)}
        </p>
      )}
      <div className="flex items-center justify-end gap-3">
        {!canEdit && <span className="text-sm text-muted-foreground">{VIEW_ONLY_TEXT}</span>}
        <Button type="submit" variant="outline" disabled={!canEdit || addNote.isPending}>
          {addNote.isPending ? "กำลังบันทึก..." : "เพิ่มบันทึก"}
        </Button>
      </div>
    </form>
  )
}
