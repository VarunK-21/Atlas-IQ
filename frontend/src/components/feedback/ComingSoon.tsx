import { EmptyState } from "./EmptyState";

type ComingSoonProps = {
  feature: string;
};

export function ComingSoon({ feature }: ComingSoonProps) {
  return (
    <EmptyState
      title={`${feature} is coming soon`}
      description="This area is intentionally disabled until the backend supports it. AtlasIQ will not display fabricated enterprise data."
    />
  );
}
