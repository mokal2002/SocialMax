import type { AiTextTaskType, SocialProvider } from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Copy, History, PenSquare, Sparkles } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { ApiClientError, fetchAiHistory, fetchAiStatus, generateAiTextApi } from "../../lib/api";
import { useAuth } from "../auth/useAuth";

const TEXT_TASK_OPTIONS: Array<{ id: AiTextTaskType; label: string }> = [
  { id: "caption", label: "Caption" },
  { id: "hashtags", label: "Hashtags" },
  { id: "ideas", label: "Ideas" },
  { id: "repurpose", label: "Repurpose" },
  { id: "rewrite", label: "Rewrite" },
  { id: "shorten", label: "Shorten" },
  { id: "expand", label: "Expand" },
  { id: "translate", label: "Translate" },
];

export function AiStudioPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { activeWorkspace } = useAuth();
  const workspaceId = activeWorkspace?.id;
  const canGenerate =
    activeWorkspace?.role === "owner" ||
    activeWorkspace?.role === "admin" ||
    activeWorkspace?.role === "editor";

  const [taskType, setTaskType] = useState<AiTextTaskType>("caption");
  const [showDemo, setShowDemo] = useState(true);
  const [topic, setTopic] = useState("Launching our new scheduling workflow for creator teams");
  const [platform, setPlatform] = useState<SocialProvider>("linkedin");
  const [tone, setTone] = useState("Clear & Practical");
  const [language, setLanguage] = useState("English");
  const [length, setLength] = useState<"short" | "medium" | "long">("medium");
  const [referenceText, setReferenceText] = useState("");
  const [draftOutput, setDraftOutput] = useState(
    "We just streamlined how creator teams plan, review, and schedule multi-platform posts—without losing brand voice consistency. Draft once, tailor per channel, and keep human approval in the loop.",
  );
  const [hashtags, setHashtags] = useState<string[]>(["#SocialMedia", "#CreatorWorkflow"]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [isLiveResult, setIsLiveResult] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const statusQuery = useQuery({
    queryKey: ["ai-status", workspaceId],
    queryFn: () => fetchAiStatus(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const historyQuery = useQuery({
    queryKey: ["ai-history", workspaceId],
    queryFn: () => fetchAiHistory(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) return;
    setErrorMsg(null);
    setGenerating(true);
    try {
      const job = await generateAiTextApi(workspaceId, {
        taskType,
        topic,
        platforms: [platform],
        tone,
        language,
        audience: "General audience",
        length,
        referenceText,
      });
      if (job.result) {
        setDraftOutput(job.result.caption);
        setHashtags(job.result.hashtags);
        setWarnings(job.result.warnings);
        setIsLiveResult(true);
      }
      await queryClient.invalidateQueries({ queryKey: ["ai-history", workspaceId] });
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : "AI generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    const fullText = `${draftOutput}${hashtags.length > 0 ? `\n\n${hashtags.join(" ")}` : ""}`;
    await navigator.clipboard?.writeText(fullText).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const providerStatus = statusQuery.data;
  const anyProviderConfigured = Boolean(
    providerStatus?.geminiConfigured || providerStatus?.openaiConfigured,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              AI Studio
            </h1>
            <StatusBadge tone={anyProviderConfigured ? "success" : "warning"}>
              {anyProviderConfigured
                ? `Provider: ${providerStatus?.defaultProvider}`
                : "Provider Setup Required"}
            </StatusBadge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Provider-agnostic AI text generation. Outputs are editable drafts and are never
            auto-published.
          </p>
        </div>
      </div>

      {!anyProviderConfigured ? (
        <DemoBanner
          title="Configure GEMINI_API_KEY or OPENAI_API_KEY on the server for live generation"
          description="All AI keys remain server-side. Toggle Demo Preview to inspect and edit a sample draft."
          showDemo={showDemo}
          onToggleDemo={() => setShowDemo((prev) => !prev)}
        />
      ) : null}

      <div role="tablist" aria-label="AI Studio text tasks" className="flex flex-wrap gap-2">
        {TEXT_TASK_OPTIONS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={taskType === tab.id}
            onClick={() => setTaskType(tab.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
              taskType === tab.id
                ? "bg-indigo-600 text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleGenerate}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Brief & Parameters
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

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="ai-platform"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Platform
              </label>
              <select
                id="ai-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value as SocialProvider)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="linkedin">LinkedIn</option>
                <option value="instagram">Instagram</option>
                <option value="facebook_page">Facebook Pages</option>
                <option value="youtube">YouTube</option>
                <option value="x">X</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-tone"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Tone
              </label>
              <input
                id="ai-tone"
                type="text"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="ai-length"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Length
              </label>
              <select
                id="ai-length"
                value={length}
                onChange={(e) => setLength(e.target.value as "short" | "medium" | "long")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="short">Short</option>
                <option value="medium">Medium</option>
                <option value="long">Long</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ai-language"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Language
              </label>
              <input
                id="ai-language"
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="ai-ref"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Reference Context (optional)
              </label>
              <input
                id="ai-ref"
                type="text"
                value={referenceText}
                onChange={(e) => setReferenceText(e.target.value)}
                placeholder="Notes, URL summary, or draft..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
            Brand Voice:{" "}
            <strong>{activeWorkspace?.brandVoice || "Not configured yet (set in Settings)"}</strong>
          </div>

          {canGenerate ? (
            <button
              type="submit"
              disabled={generating || !anyProviderConfigured}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {generating ? "Generating..." : "Generate with AI"}
            </button>
          ) : null}
        </form>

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
              {isLiveResult
                ? "AI-Generated"
                : showDemo
                  ? "AI-Generated (DEMO)"
                  : "Awaiting Provider"}
            </StatusBadge>
          </div>

          {isLiveResult || showDemo ? (
            <>
              <textarea
                rows={6}
                aria-label="Editable AI draft"
                value={draftOutput}
                onChange={(e) => setDraftOutput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {hashtags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
              {warnings.length > 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                  {warnings.join(" • ")}
                </div>
              ) : null}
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
                  onClick={() =>
                    navigate("/composer", {
                      state: {
                        initialCaption: `${draftOutput}${hashtags.length > 0 ? `\n\n${hashtags.join(" ")}` : ""}`,
                      },
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  Send to Composer
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Configure GEMINI_API_KEY or OPENAI_API_KEY in <code>.env</code> to generate live copy.
            </p>
          )}
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Generation History
          </h2>
        </div>
        <div className="mt-4 space-y-2 text-xs">
          {(historyQuery.data ?? []).map((job) => (
            <div
              key={job.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div>
                <span className="font-medium text-slate-900 dark:text-white">
                  {job.inputSummary}
                </span>
                <span className="ml-2 text-slate-500">
                  ({job.provider}/{job.modelName})
                </span>
              </div>
              <StatusBadge tone={job.status === "completed" ? "success" : "danger"}>
                {job.status}
              </StatusBadge>
            </div>
          ))}
          {(historyQuery.data ?? []).length === 0 ? (
            <p className="text-slate-500">No AI generation jobs recorded for this workspace yet.</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
