import { Skeleton } from "./Skeleton";

export function PageSkeleton() {
  return (
    <div className="min-h-screen p-6 md:p-10">
      <div className="mx-auto max-w-6xl">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-8 h-12 w-3/5" />
        <Skeleton className="mt-4 h-5 w-2/5" />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </div>
    </div>
  );
}
