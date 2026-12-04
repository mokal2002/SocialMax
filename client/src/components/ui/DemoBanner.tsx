import { Sparkles } from "lucide-react";
import { Badge } from "./badge";
import { Button } from "./button";

interface DemoBannerProps {
  description?: string;
  showDemo?: boolean;
  onToggleDemo?: () => void;
  enabled?: boolean;
}

export function DemoBanner({
  description,
  showDemo = true,
  onToggleDemo,
  enabled = true,
}: DemoBannerProps) {
  if (!enabled) return null;

  return (
    <div
      role="status"
      className="flex flex-col justify-between gap-3 rounded-xl border border-amber-300/70 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-950 sm:flex-row sm:items-center dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <Sparkles
          className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <span className="font-semibold">Demo Preview: </span>
          <span>
            {description ??
              "Sample preview data is clearly labeled and never replaces real workspace records."}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Badge variant="warning">Demo</Badge>
        {onToggleDemo ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleDemo}
            className="h-7 text-xs"
          >
            {showDemo ? "Hide Sample Data" : "Show Sample Data"}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
