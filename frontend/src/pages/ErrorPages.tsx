import { Link, useRouteError } from "react-router-dom";
import { EmptyState } from "../components/feedback/EmptyState";
import { ErrorState } from "../components/feedback/ErrorState";
import { Button } from "../components/ui/Button";

export function NotFoundPage() {
  return (
    <EmptyState
      action={
        <Link to="/">
          <Button>Back to dashboard</Button>
        </Link>
      }
      description="The requested page does not exist in AtlasIQ."
      title="404: Page not found"
    />
  );
}

export function ForbiddenPage() {
  return (
    <ErrorState
      description="Your current account does not have access to this area."
      title="403: Access denied"
    />
  );
}

export function UnauthorizedPage() {
  return (
    <EmptyState
      action={
        <Link to="/login">
          <Button>Sign in</Button>
        </Link>
      }
      description="Please sign in again to continue."
      title="Unauthorized"
    />
  );
}

export function OfflinePage() {
  return (
    <ErrorState
      description="AtlasIQ cannot reach the backend. Check that the API server is running and your connection is available."
      title="Offline"
    />
  );
}

export function RouteErrorPage() {
  const error = useRouteError();
  const description =
    error instanceof Error
      ? error.message
      : "AtlasIQ encountered an unexpected route error.";

  return <ErrorState description={description} title="500: Application error" />;
}
