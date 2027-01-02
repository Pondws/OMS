"use client"

import { useEffect } from "react"
import { ListPlus, Plus } from "lucide-react"
import { useFieldArray, useFormContext, useWatch } from "react-hook-form"

import { CardBody } from "@/components/shared/card-body"
import { FieldMessage } from "@/components/shared/field-message"
import { Button } from "@/components/ui/button"

import { MAX_GROUPS, MAX_OPTIONS } from "./product-set.const"
import { newGroup, type ProductSetFormValues, type SetGroupValues } from "./product-set.schema"
import { SetGroupFields } from "./set-group-fields"

const KIND_TEXT: Record<SetGroupValues["kind"], string> = {
  FIXED: "ของตายตัว",
  CHOICE: "กลุ่มให้เลือก",
}

export function SetGroupsField({ canEdit }: { canEdit: boolean }) {
  const {
    control,
    trigger,
    formState: { errors, isSubmitted },
  } = useFormContext<ProductSetFormValues>()
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "groups",
    keyName: "key",
  })
  const groups = useWatch({ control, name: "groups" })
  const error = errors.groups?.root?.message ?? errors.groups?.message
  const isFull = groups.reduce((sum, { options }) => sum + options.length, 0) >= MAX_OPTIONS

  // กฎของกลุ่มขึ้นกับหลายช่อง แต่ฟอร์มตรวจซ้ำเฉพาะช่องที่พิมพ์ ข้อความเก่าจึงค้างถ้าไม่ตรวจทั้งชุด
  useEffect(() => {
    if (isSubmitted) void trigger("groups")
  }, [groups, isSubmitted, trigger])

  const add = (kind: SetGroupValues["kind"]) =>
    append(newGroup(kind), {
      shouldFocus: kind === "CHOICE",
      focusName: `groups.${fields.length}.name`,
    })

  return (
    <CardBody
      title="ของในเซ็ต"
      description="ของตายตัวได้ครบทุกเซ็ต ส่วนกลุ่มให้เลือกใช้เปลี่ยนชิ้นหนึ่งเป็นอย่างอื่น (เลือก 1 ชิ้น) หรือเลือกหลายชิ้นจากรายการ"
    >
      <div className="space-y-3">
        {fields.length === 0 && (
          <p className="rounded-sm border border-dashed p-6 text-center text-sm text-muted-foreground-strong">
            ยังไม่มีของในเซ็ต
          </p>
        )}
        <ol className="space-y-3">
          {fields.map((field, index) => (
            <li key={field.key} className="space-y-3 rounded-md border p-4">
              <p className="text-xs font-medium text-muted-foreground-strong">
                {index + 1}. {KIND_TEXT[field.kind]}
              </p>
              <SetGroupFields
                index={index}
                // ค่าจาก useWatch ตามมาหลังเพิ่มกลุ่มหนึ่งรอบ ถ้ารอ ช่องชื่อจะยังไม่มีให้โฟกัส
                group={groups[index] ?? field}
                canEdit={canEdit}
                isFull={isFull}
                isFirst={index === 0}
                isLast={index === fields.length - 1}
                onMove={(step) => move(index, index + step)}
                onRemove={() => remove(index)}
              />
            </li>
          ))}
        </ol>
        <FieldMessage message={error} />
        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={fields.length >= MAX_GROUPS || isFull}
              onClick={() => add("FIXED")}
            >
              <Plus />
              เพิ่มของตายตัว
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={fields.length >= MAX_GROUPS || isFull}
              onClick={() => add("CHOICE")}
            >
              <ListPlus />
              เพิ่มกลุ่มให้เลือก
            </Button>
            {fields.length >= MAX_GROUPS && (
              <span className="text-sm text-muted-foreground-strong">ครบ {MAX_GROUPS} กลุ่มแล้ว</span>
            )}
            {isFull && (
              <span className="text-sm text-muted-foreground-strong">
                ครบ {MAX_OPTIONS} ตัวเลือกแล้ว
              </span>
            )}
          </div>
        )}
      </div>
    </CardBody>
  )
}
