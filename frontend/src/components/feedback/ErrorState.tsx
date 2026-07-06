import { RefreshCcw } from "lucide-react";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

type ErrorStateProps = {
  title?: string;
  description?: string;
  onRetry?: () => void;
};

export function ErrorState({
  title = "Something went wrong",
  description = "AtlasIQ could not complete the request. Please try again.",
  onRetry,
}: ErrorStateProps) {
  return (
    <Card className="border-danger/20 bg-danger/5">
      <h2 className="font-display text-2xl font-semibold text-primary">
        {title}
      </h2>
      <p className="mt-3 text-sm leading-6 text-primary-muted/70">
        {description}
      </p>
      {onRetry ? (
        <Button className="mt-6" onClick={onRetry} variant="secondary">
          <RefreshCcw className="h-4 w-4" />
          Retry
        </Button>
      ) : null}
    </Card>
  );
}
