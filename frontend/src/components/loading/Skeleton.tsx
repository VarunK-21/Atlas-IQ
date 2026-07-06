import type { HTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-xl bg-white/[0.07] shadow-[0_0_30px_rgba(123,208,255,0.04)]",
        className,
      )}
      {...props}
    />
  );
}
