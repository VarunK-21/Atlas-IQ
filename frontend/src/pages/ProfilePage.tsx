import { Mail, UserCircle } from "lucide-react";
import { useAuth } from "../auth/useAuth";
import { ComingSoon } from "../components/feedback/ComingSoon";
import { Card } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";

export function ProfilePage() {
  const { user } = useAuth();

  return (
    <>
      <PageHeader
        description="Profile data is loaded from the authenticated backend user."
        eyebrow="Account"
        title="Profile"
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <Card>
          <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-3xl border border-secondary/20 bg-secondary/10 text-secondary">
            <UserCircle className="h-8 w-8" />
          </div>
          <dl className="space-y-6">
            <div>
              <dt className="font-mono text-xs uppercase tracking-[0.22em] text-outline">
                Username
              </dt>
              <dd className="mt-2 text-xl font-semibold text-primary">
                {user?.username}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs uppercase tracking-[0.22em] text-outline">
                Email
              </dt>
              <dd className="mt-2 flex items-center gap-2 text-xl font-semibold text-primary">
                <Mail className="h-5 w-5 text-secondary" />
                {user?.email}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs uppercase tracking-[0.22em] text-outline">
                User ID
              </dt>
              <dd className="mt-2 text-xl font-semibold text-primary">
                {user?.id}
              </dd>
            </div>
          </dl>
        </Card>
        <ComingSoon feature="Profile settings" />
      </div>
    </>
  );
}
