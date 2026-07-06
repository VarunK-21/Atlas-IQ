import type { ReactNode } from "react";
import { Card } from "../ui/Card";

type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <Card className="flex min-h-64 flex-col items-center justify-center text-center">
      <div className="mb-5 h-12 w-12 rounded-2xl border border-secondary/20 bg-secondary/10 shadow-[0_0_32px_rgba(123,208,255,0.12)]" />
      <h2 className="font-display text-2xl font-semibold text-primary">
        {title}
      </h2>
      <p className="mt-3 max-w-xl text-sm leading-6 text-primary-muted/70">
        {description}
      </p>
      {action ? <div className="mt-6">{action}</div> : null}
    </Card>
  );
}
