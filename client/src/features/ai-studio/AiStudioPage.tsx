import { Copy, PenSquare, Sparkles } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { useAuth } from "../auth/useAuth";

const AI_TABS = ["Caption", "Hashtags", "Ideas", "Repurpose", "Image", "Video"] as const;
type AiTab = (typeof AI_TABS)[number];

export function AiStudioPage() {
  const navigate = useNavigate();
  const { activeWorkspace } = useAuth();
  const [activeTab, setActiveTab] = useState<AiTab>("Caption");
  const [showDemo, setShowDemo] = useState(true);
  const [topic, setTopic] = useState("Launching our new scheduling workflow for creator teams");
  const [platform, setPlatform] = useState("LinkedIn");
  const [tone, setTone] = useState("Clear & Practical");
  const [draftOutput, setDraftOutput] = useState(
    "We just streamlined how creator teams plan, review, and schedule multi-platform posts—without losing brand voice consistency. Draft once, tailor per channel, and keep human approval in the loop.",
  );
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard?.writeText(draftOutput).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            AI Studio
          </h1>
          <StatusBadge tone="indigo">Phases 5 & 6</StatusBadge>
        </div>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Provider-agnostic AI text, image, and async video generation. Outputs are always editable
          drafts.
        </p>
      </div>

      <DemoBanner
        title="AI Provider Configuration Required for Live Generation"
        description="Configure GEMINI_API_KEY or OPENAI_API_KEY on the server in Phases 5–6. Below is an editable demo preview."
        showDemo={showDemo}
        onToggleDemo={() => setShowDemo((prev) => !prev)}
      />

      <div role="tablist" aria-label="AI Studio tools" className="flex flex-wrap gap-2">
        {AI_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
              activeTab === tab
                ? "bg-indigo-600 text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {activeTab} Brief
          </h2>

          <div>
            <label
              htmlFor="ai-topic"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Topic or Brief
            </label>
            <textarea
              id="ai-topic"
              rows={3}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ai-platform"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Target Platform
              </label>
              <select
                id="ai-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option>LinkedIn</option>
                <option>Instagram</option>
                <option>Facebook Pages</option>
                <option>YouTube</option>
                <option>X</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-tone"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Tone
              </label>
              <select
                id="ai-tone"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option>Clear & Practical</option>
                <option>Executive</option>
                <option>Conversational</option>
                <option>Educational</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
            Workspace Brand Voice:{" "}
            <strong>{activeWorkspace?.brandVoice || "Not configured yet (set in Settings)"}</strong>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-violet-600 dark:text-violet-400"
                aria-hidden="true"
              />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Editable Draft
              </h2>
            </div>
            <StatusBadge tone="indigo">
              {showDemo ? "AI-Generated (DEMO)" : "Awaiting Provider"}
            </StatusBadge>
          </div>

          {showDemo ? (
            <>
              <textarea
                rows={6}
                aria-label="Editable AI draft"
                value={draftOutput}
                onChange={(e) => setDraftOutput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="flex flex-wrap justify-between gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {copied ? "Copied!" : "Copy Draft"}
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/composer", { state: { initialCaption: draftOutput } })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  Send to Composer
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Live AI generation will activate in Phases 5–6 once server-side Gemini or OpenAI
              credentials are configured.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
