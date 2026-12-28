import { Skeleton } from "@/components/ui/skeleton"

export function FormSkeleton({ fields = 1 }: { fields?: number }) {
  return (
    <div role="status" className="skeleton-delay space-y-4">
      <span className="sr-only">กำลังโหลด</span>
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-9 pointer-coarse:h-11" />
        </div>
      ))}
    </div>
  )
}
