import { PLATFORM_CAPABILITY_RULES, type SocialProvider } from "@socialmax/shared";
import { AlertCircle, CalendarClock } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";

interface ScheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  timezone: string;
  selectedPlatforms: SocialProvider[];
  previewText: string;
  validationWarnings: string[];
  onConfirmSchedule: (scheduledIso: string) => Promise<void>;
}

function getDefaultLocalDateAndTime(): { date: string; time: string } {
  const d = new Date(Date.now() + 3600_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

export function ScheduleDialog({
  open,
  onOpenChange,
  title,
  timezone,
  selectedPlatforms,
  previewText,
  validationWarnings,
  onConfirmSchedule,
}: ScheduleDialogProps) {
  const [dateValue, setDateValue] = useState(() => getDefaultLocalDateAndTime().date);
  const [timeValue, setTimeValue] = useState(() => getDefaultLocalDateAndTime().time);
  const [submitting, setSubmitting] = useState(false);

  const parsedLocal = new Date(`${dateValue}T${timeValue}:00`);
  const isValidDate = !Number.isNaN(parsedLocal.getTime());

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidDate) return;
    setSubmitting(true);
    try {
      await onConfirmSchedule(parsedLocal.toISOString());
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-primary" />
            <span>Schedule Post</span>
          </DialogTitle>
          <DialogDescription>
            Schedule &ldquo;{title}&rdquo; for queued publishing. Workspace timezone:{" "}
            <strong>{timezone}</strong>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleConfirm} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="sched-date">Date</Label>
              <Input
                id="sched-date"
                type="date"
                required
                value={dateValue}
                onChange={(e) => setDateValue(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sched-time">Time (Local)</Label>
              <Input
                id="sched-time"
                type="time"
                required
                value={timeValue}
                onChange={(e) => setTimeValue(e.target.value)}
              />
            </div>
          </div>

          {isValidDate ? (
            <p className="text-xs text-muted-foreground">
              Stored UTC timestamp:{" "}
              <code className="rounded bg-muted px-1.5 py-0.5">{parsedLocal.toISOString()}</code>
            </p>
          ) : null}

          <div className="space-y-1.5">
            <Label>Target Platforms</Label>
            <div className="flex flex-wrap gap-1.5">
              {selectedPlatforms.map((p) => (
                <Badge key={p} variant="secondary">
                  {PLATFORM_CAPABILITY_RULES[p].label}
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Final Content Preview</Label>
            <div className="max-h-28 overflow-y-auto rounded-lg border bg-muted/40 p-3 text-xs whitespace-pre-wrap">
              {previewText || "No caption entered."}
            </div>
          </div>

          {validationWarnings.length > 0 ? (
            <div className="space-y-1 rounded-lg border border-amber-300/70 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
              {validationWarnings.map((w) => (
                <div key={w} className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || !isValidDate || validationWarnings.length > 0}
            >
              {submitting ? "Scheduling..." : "Confirm Schedule"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
