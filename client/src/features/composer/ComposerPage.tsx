import { AlertCircle, CheckCircle2, ImagePlus, Send, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { StatusBadge } from "../../components/ui/StatusBadge";

const COMPOSER_PLATFORMS = [
  { id: "instagram", label: "Instagram", maxChars: 2200, mediaRequired: true },
  { id: "facebook_page", label: "Facebook Pages", maxChars: 63206, mediaRequired: false },
  { id: "linkedin", label: "LinkedIn", maxChars: 3000, mediaRequired: false },
  { id: "x", label: "X", maxChars: 280, mediaRequired: false },
  { id: "youtube", label: "YouTube", maxChars: 5000, mediaRequired: true },
] as const;

export function ComposerPage() {
  const location = useLocation();
  const initialDraft = (location.state as { initialCaption?: string } | null)?.initialCaption ?? "";

  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(["instagram", "linkedin"]);
  const [activePreviewPlatform, setActivePreviewPlatform] = useState<string>("instagram");
  const [baseCaption, setBaseCaption] = useState(initialDraft);
  const [variantOverrides, setVariantOverrides] = useState<Record<string, string>>({});
  const [localSavedMessage, setLocalSavedMessage] = useState<string | null>(null);

  const togglePlatform = (id: string) => {
    setSelectedPlatforms((prev) => {
      const next = prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id];
      if (next.length > 0 && !next.includes(activePreviewPlatform)) {
        setActivePreviewPlatform(next[0]!);
      }
      return next;
    });
  };

  const activePlatformMeta =
    COMPOSER_PLATFORMS.find((p) => p.id === activePreviewPlatform) ?? COMPOSER_PLATFORMS[0];
  const activeCaption = variantOverrides[activePlatformMeta.id] ?? baseCaption;
  const overLimit = activeCaption.length > activePlatformMeta.maxChars;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Create Post
            </h1>
            <StatusBadge tone="indigo">Phase 7 & 9 Persistence</StatusBadge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Craft a base post and customize platform-specific variants with capability validation.
          </p>
        </div>

        <Link
          to="/ai-studio"
          className="inline-flex items-center gap-2 self-start rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-xs font-medium text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Draft with AI Studio
        </Link>
      </div>

      {localSavedMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs text-indigo-800 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{localSavedMessage}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Target Platforms
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {COMPOSER_PLATFORMS.map((platform) => {
                const selected = selectedPlatforms.includes(platform.id);
                return (
                  <button
                    key={platform.id}
                    type="button"
                    onClick={() => togglePlatform(platform.id)}
                    aria-pressed={selected}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                      selected
                        ? "border-indigo-500 bg-indigo-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {platform.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="base-caption"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              2. Base Caption
            </label>
            <textarea
              id="base-caption"
              rows={4}
              value={baseCaption}
              onChange={(e) => setBaseCaption(e.target.value)}
              placeholder="Write your core message here. Customize per-platform variants on the right..."
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Link
              to="/media"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              Attach Media (Phase 4)
            </Link>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setLocalSavedMessage(
                    "Preview validated locally. Server draft persistence and BullMQ scheduling are implemented in Phases 7 & 9.",
                  )
                }
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Validate Draft
              </button>
              <button
                type="button"
                disabled
                title="Publishing requires connected OAuth accounts (Phase 8) and queue worker (Phase 9)"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600/50 px-3.5 py-2 text-xs font-medium text-white cursor-not-allowed"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Schedule / Publish (Phase 9)
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Platform Variant & Validation
          </div>

          <div className="flex flex-wrap gap-1.5">
            {selectedPlatforms.map((id) => {
              const meta = COMPOSER_PLATFORMS.find((p) => p.id === id);
              if (!meta) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActivePreviewPlatform(id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                    activePreviewPlatform === id
                      ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  }`}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {activePlatformMeta.label} Caption
              </span>
              <span className={overLimit ? "font-semibold text-rose-600" : "text-slate-500"}>
                {activeCaption.length} / {activePlatformMeta.maxChars}
              </span>
            </div>
            <textarea
              rows={5}
              aria-label={`${activePlatformMeta.label} variant caption`}
              value={activeCaption}
              onChange={(e) =>
                setVariantOverrides((prev) => ({
                  ...prev,
                  [activePlatformMeta.id]: e.target.value,
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {activePlatformMeta.mediaRequired ? (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{activePlatformMeta.label} requires media attachment before publishing.</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
