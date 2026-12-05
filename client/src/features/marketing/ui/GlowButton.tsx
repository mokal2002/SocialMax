import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface GlowButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  to?: string;
  variant?: "primary" | "ghost";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function GlowButton({
  children,
  to,
  variant = "primary",
  size = "md",
  className,
  ...props
}: GlowButtonProps) {
  const sizeClasses =
    size === "sm" ? "h-9 px-4 text-xs" : size === "lg" ? "h-12 px-7 text-sm" : "h-10 px-5 text-sm";

  const baseClasses = cn(
    "relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A1A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05030A]",
    sizeClasses,
    variant === "primary"
      ? "marketing-btn-shimmer text-white shadow-[0_0_28px_-4px_rgba(255,106,26,0.55),0_0_48px_-12px_rgba(139,61,255,0.5)] hover:scale-[1.02] hover:shadow-[0_0_36px_-2px_rgba(255,46,77,0.7),0_0_64px_-10px_rgba(139,61,255,0.65)] active:scale-[0.99]"
      : "border border-white/15 bg-white/5 text-white/90 backdrop-blur-md hover:border-white/30 hover:bg-white/10 hover:text-white",
    className,
  );

  const style =
    variant === "primary"
      ? { backgroundImage: "linear-gradient(135deg, #FF6A1A 0%, #FF2E4D 50%, #8B3DFF 100%)" }
      : undefined;

  if (to) {
    return (
      <Link to={to} className={baseClasses} style={style}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" className={baseClasses} style={style} {...props}>
      {children}
    </button>
  );
}
