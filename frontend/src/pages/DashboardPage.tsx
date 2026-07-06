import { Database, MessageSquare, Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listChats } from "../api/chats";
import { listCollections } from "../api/collections";
import type { Chat, Collection } from "../api/types";
import { useAuth } from "../auth/useAuth";
import { EmptyState } from "../components/feedback/EmptyState";
import { ErrorState } from "../components/feedback/ErrorState";
import { Skeleton } from "../components/loading/Skeleton";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";

export function DashboardPage() {
  const { user } = useAuth();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const loadDashboard = useCallback(async () => {
    setHasError(false);
    setIsLoading(true);

    try {
      const [collectionData, chatData] = await Promise.all([
        listCollections(),
        listChats(),
      ]);
      setCollections(collectionData);
      setChats(chatData);
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (hasError) {
    return <ErrorState onRetry={() => void loadDashboard()} />;
  }

  return (
    <>
      <PageHeader
        description="Use uploaded documents as the source of truth for grounded AI answers."
        eyebrow="Command Center"
        title={`Welcome back${user?.username ? `, ${user.username}` : ""}.`}
        actions={
          <Link to="/collections">
            <Button>
              <Plus className="h-4 w-4" />
              New Knowledge Base
            </Button>
          </Link>
        }
      />

      {isLoading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <Card>
            <Database className="mb-8 h-6 w-6 text-secondary" />
            <p className="font-display text-4xl font-semibold text-primary">
              {collections.length}
            </p>
            <p className="mt-2 text-sm text-primary-muted/65">
              Knowledge bases
            </p>
          </Card>
          <Card>
            <MessageSquare className="mb-8 h-6 w-6 text-secondary" />
            <p className="font-display text-4xl font-semibold text-primary">
              {chats.length}
            </p>
            <p className="mt-2 text-sm text-primary-muted/65">
              Conversations
            </p>
          </Card>
          <Card>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.24em] text-secondary">
              Analytics
            </p>
            <p className="mt-8 font-display text-2xl font-semibold text-primary">
              Coming soon
            </p>
            <p className="mt-2 text-sm leading-6 text-primary-muted/65">
              Usage metrics are hidden until the backend exposes real analytics.
            </p>
          </Card>
        </div>
      )}

      {!isLoading && collections.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            action={
              <Link to="/collections">
                <Button>Create your first knowledge base</Button>
              </Link>
            }
            description="Create a collection, upload PDFs, then start a document-grounded conversation."
            title="No knowledge bases yet"
          />
        </div>
      ) : null}
    </>
  );
}
