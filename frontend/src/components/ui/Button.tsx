import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  children: ReactNode;
};

const variantClassNames: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-background shadow-[0_0_24px_rgba(123,208,255,0.12)] hover:bg-primary/90",
  secondary:
    "glass-subtle text-primary hover:border-secondary/40 hover:bg-white/10",
  ghost: "text-primary-muted hover:bg-white/6 hover:text-primary",
  danger:
    "border border-danger/30 bg-danger/10 text-danger hover:bg-danger/15",
};

export function Button({
  className,
  variant = "primary",
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50",
        variantClassNames[variant],
        className,
      )}
      type={type}
      {...props}
    >
      {children}
    </button>
  );
}
