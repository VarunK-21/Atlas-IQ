import type { InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "focus-ring w-full rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-primary placeholder:text-outline",
        className,
      )}
      {...props}
    />
  );
}
