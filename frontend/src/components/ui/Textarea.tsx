import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      className={cn(
        "focus-ring w-full resize-none rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-primary placeholder:text-outline",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
