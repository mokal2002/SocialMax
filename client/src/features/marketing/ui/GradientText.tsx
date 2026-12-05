import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface GradientTextProps {
  children: ReactNode;
  className?: string;
  shimmer?: boolean;
}

export function GradientText({ children, className, shimmer = true }: GradientTextProps) {
  return (
    <span
      className={cn(
        "marketing-gradient-text inline-block",
        shimmer && "marketing-shimmer-text",
        className,
      )}
    >
      {children}
    </span>
  );
}
