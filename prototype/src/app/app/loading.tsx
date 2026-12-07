import { Skeleton } from "@/components/ui/skeleton";

/** Instant feedback while a workspace page loads (keeps the sidebar and top bar in place). */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="mt-2 h-4 w-80 max-w-full" />
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
      </div>
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  );
}
