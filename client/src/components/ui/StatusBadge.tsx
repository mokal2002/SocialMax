import type { ReactNode } from "react";
import { Badge } from "./badge";

type BadgeTone = "success" | "warning" | "danger" | "indigo" | "neutral";

const TONE_TO_VARIANT: Record<
  BadgeTone,
  "success" | "warning" | "destructive" | "accent" | "secondary"
> = {
  success: "success",
  warning: "warning",
  danger: "destructive",
  indigo: "accent",
  neutral: "secondary",
};

interface StatusBadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
}

export function StatusBadge({ tone = "neutral", children }: StatusBadgeProps) {
  return <Badge variant={TONE_TO_VARIANT[tone]}>{children}</Badge>;
}
