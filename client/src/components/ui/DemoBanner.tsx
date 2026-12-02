import { FlaskConical } from "lucide-react";
import { StatusBadge } from "./StatusBadge";

interface DemoBannerProps {
  title?: string;
  description: string;
  showDemo: boolean;
  onToggleDemo: () => void;
}

export function DemoBanner({
  title = "Demo Preview Mode",
  description,
  showDemo,
  onToggleDemo,
}: DemoBannerProps) {
  return (
    <div className="flex flex-col justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center dark:border-indigo-900/60 dark:bg-indigo-950/30">
      <div className="flex items-start gap-3">
        <FlaskConical
          className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400"
          aria-hidden="true"
        />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-slate-900 dark:text-white">{title}</span>
            <StatusBadge tone="indigo">DEMO DATA</StatusBadge>
          </div>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{description}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggleDemo}
        className="self-start rounded-xl border border-indigo-300 bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-50 sm:self-center dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-slate-800"
      >
        {showDemo ? "View Empty Live State" : "Show Demo Preview"}
      </button>
    </div>
  );
}
