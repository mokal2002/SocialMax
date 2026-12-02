import { FolderOpen, Grid, List, Search } from "lucide-react";
import { useState } from "react";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { EmptyState } from "../../components/ui/EmptyState";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { DEMO_MEDIA_ITEMS } from "../demo/demoData";

export function MediaLibraryPage() {
  const [showDemo, setShowDemo] = useState(true);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState("");

  const filtered = DEMO_MEDIA_ITEMS.filter((item) =>
    item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Media Library
            </h1>
            <StatusBadge tone="warning">Google Drive: Not Connected</StatusBadge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Private Google Drive archive (Phase 4) with MongoDB metadata and optional CDN delivery.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setLayout("grid")}
            aria-label="Grid view"
            className={`rounded-lg p-1.5 ${
              layout === "grid" ? "bg-indigo-600 text-white" : "text-slate-500"
            }`}
          >
            <Grid className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setLayout("list")}
            aria-label="List view"
            className={`rounded-lg p-1.5 ${
              layout === "list" ? "bg-indigo-600 text-white" : "text-slate-500"
            }`}
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <DemoBanner
        title="Google Drive Integration Unlocks in Phase 4"
        description="Files remain private in your Drive by default; MongoDB stores Drive file IDs and metadata only."
        showDemo={showDemo}
        onToggleDemo={() => setShowDemo((prev) => !prev)}
      />

      {showDemo ? (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search demo media..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div
            className={
              layout === "grid" ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "space-y-2.5"
            }
          >
            {filtered.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {item.name}
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {item.type} • {item.size} • {item.folder}
                    </div>
                  </div>
                  <StatusBadge tone="indigo">
                    {item.source === "ai_generated" ? "AI Demo" : "Demo"}
                  </StatusBadge>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState
          icon={FolderOpen}
          title="No media assets yet"
          description="Connect Google Drive in Phase 4 to upload, organize, and attach media to your posts."
        />
      )}
    </div>
  );
}
