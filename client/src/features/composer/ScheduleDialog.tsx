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
  const [dateValue, setDateValue] = useState(() => {
    const d = new Date(Date.now() + 3600_000);
    return d.toISOString().slice(0, 10);
  });
  const [timeValue, setTimeValue] = useState(() => {
    const d = new Date(Date.now() + 3600_000);
    return d.toISOString().slice(11, 16);
  });
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    const combined = new Date(`${dateValue}T${timeValue}:00`);
    if (Number.isNaN(combined.getTime())) return;
    setSubmitting(true);
    try {
      await onConfirmSchedule(combined.toISOString());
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
              <Label htmlFor="sched-time">Time ({timezone})</Label>
              <Input
                id="sched-time"
                type="time"
                required
                value={timeValue}
                onChange={(e) => setTimeValue(e.target.value)}
              />
            </div>
          </div>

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
            <Button type="submit" disabled={submitting || validationWarnings.length > 0}>
              {submitting ? "Scheduling..." : "Confirm Schedule"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
