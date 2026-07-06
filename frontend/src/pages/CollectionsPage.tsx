import { AxiosError } from "axios";
import { Database, Pencil, Plus, Search } from "lucide-react";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { createCollection, listCollections, updateCollection } from "../api/collections";
import type { Collection } from "../api/types";
import { EmptyState } from "../components/feedback/EmptyState";
import { ErrorState } from "../components/feedback/ErrorState";
import { Skeleton } from "../components/loading/Skeleton";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { PageHeader } from "../components/ui/PageHeader";
import { Textarea } from "../components/ui/Textarea";

export function CollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [renameTarget, setRenameTarget] = useState<Collection | null>(null);
  const [renameName, setRenameName] = useState("");
  const [renameDescription, setRenameDescription] = useState("");

  const loadCollections = useCallback(async (query: string) => {
    setHasError(false);
    setIsLoading(true);

    try {
      setCollections(await listCollections(query));
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCollections("");
  }, [loadCollections]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsCreating(true);

    try {
      const created = await createCollection({
        name,
        description: description.trim() || null,
      });
      setCollections((current) => [created, ...current]);
      setName("");
      setDescription("");
      toast.success("Knowledge base created");
    } catch (error) {
      const message =
        error instanceof AxiosError
          ? error.response?.data?.detail ?? "Could not create collection"
          : "Could not create collection";
      toast.error(message);
    } finally {
      setIsCreating(false);
    }
  }

  function openRenameDialog(collection: Collection) {
    setRenameTarget(collection);
    setRenameName(collection.name);
    setRenameDescription(collection.description ?? "");
  }

  async function handleRenameCollection() {
    if (!renameTarget) {
      return;
    }

    try {
      const updated = await updateCollection(renameTarget.id, {
        name: renameName.trim(),
        description: renameDescription.trim() || null,
      });
      setCollections((current) =>
        current.map((collection) =>
          collection.id === updated.id ? updated : collection,
        ),
      );
      setRenameTarget(null);
      toast.success("Knowledge base renamed");
    } catch (error) {
      const message =
        error instanceof AxiosError
          ? error.response?.data?.detail ?? "Could not rename knowledge base"
          : "Could not rename knowledge base";
      toast.error(message);
    }
  }

  if (hasError) {
    return <ErrorState onRetry={() => void loadCollections(search)} />;
  }

  return (
    <>
      <PageHeader
        description="Create, organize, search, and manage the workspaces that contain your enterprise knowledge."
        eyebrow="Knowledge Library"
        title="Knowledge Bases"
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section>
          <form
            className="mb-6 flex gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void loadCollections(search);
            }}
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <Input
                className="pl-11"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search knowledge bases"
                value={search}
              />
            </div>
            <Button type="submit" variant="secondary">
              Search
            </Button>
          </form>

          {isLoading ? (
            <div className="grid gap-5 lg:grid-cols-2">
              <Skeleton className="h-52" />
              <Skeleton className="h-52" />
              <Skeleton className="h-52" />
            </div>
          ) : collections.length === 0 ? (
            <EmptyState
              description={
                search
                  ? "No knowledge bases matched your search."
                  : "Create a collection to begin uploading PDFs."
              }
              title={search ? "No results found" : "No knowledge bases yet"}
            />
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {collections.map((collection) => (
                <Card className="min-h-52" key={collection.id}>
                  <div className="mb-8 flex items-start justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-secondary/20 bg-secondary/10 text-secondary">
                      <Database className="h-5 w-5" />
                    </div>
                    <Button
                      className="h-9 w-9 rounded-xl px-0"
                      onClick={() => openRenameDialog(collection)}
                      variant="ghost"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-primary">
                    {collection.name}
                  </h2>
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-primary-muted/65">
                    {collection.description || "No description provided."}
                  </p>
                  <p className="mt-6 font-mono text-xs uppercase tracking-[0.22em] text-outline">
                    Collection #{collection.id}
                  </p>
                  <Link
                    className="mt-6 inline-flex rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-primary-muted transition hover:border-secondary/30 hover:bg-white/[0.055] hover:text-primary"
                    to={`/documents?collectionId=${collection.id}`}
                  >
                    Open Document Library
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </section>

        <Card className="h-fit">
          <h2 className="font-display text-2xl font-semibold text-primary">
            Create Knowledge Base
          </h2>
          <p className="mt-2 text-sm leading-6 text-primary-muted/65">
            Give the collection a clear name. Documents and chats will be scoped
            to it.
          </p>
          <form className="mt-6 space-y-4" onSubmit={handleCreate}>
            <Input
              maxLength={255}
              onChange={(event) => setName(event.target.value)}
              placeholder="Product API Docs"
              required
              value={name}
            />
            <Textarea
              maxLength={500}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Optional description"
              rows={4}
              value={description}
            />
            <Button className="w-full" disabled={isCreating} type="submit">
              <Plus className="h-4 w-4" />
              {isCreating ? "Creating" : "Create Collection"}
            </Button>
          </form>
        </Card>
      </div>

      {renameTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-md rounded-3xl p-6">
            <p className="font-display text-xl font-semibold text-primary">
              Rename knowledge base
            </p>
            <form
              className="mt-4 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void handleRenameCollection();
              }}
            >
              <label className="block space-y-2">
                <span className="text-sm text-primary-muted/60">Name</span>
                <Input
                  autoFocus
                  onChange={(event) => setRenameName(event.target.value)}
                  value={renameName}
                />
              </label>
              <label className="block space-y-2">
                <span className="text-sm text-primary-muted/60">Description</span>
                <Textarea
                  onChange={(event) => setRenameDescription(event.target.value)}
                  rows={3}
                  value={renameDescription}
                />
              </label>
              <div className="flex justify-end gap-2">
                <Button
                  onClick={() => setRenameTarget(null)}
                  type="button"
                  variant="ghost"
                >
                  Cancel
                </Button>
                <Button disabled={!renameName.trim()} type="submit">
                  Save
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
