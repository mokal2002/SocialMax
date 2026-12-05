import { ArrowLeft, ArrowRight, Check, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useProductTour } from "@/hooks/useProductTour";

interface TourStep {
  id: string;
  target?: string;
  title: string;
  description: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: "welcome",
    title: "Welcome to SocialMax",
    description:
      "Your AI-powered social media command center. Let's take a quick 30-second tour of the key tools in your workspace.",
  },
  {
    id: "workspace",
    target: '[data-tour="workspace-switcher"]',
    title: "Multi-Tenant Workspaces",
    description:
      "Switch between brands or client workspaces anytime, or create a new isolated workspace with its own brand voice and credentials.",
  },
  {
    id: "composer",
    target: '[data-tour="nav-composer"]',
    title: "Smart Composer & Live Previews",
    description:
      "Draft multi-platform posts, customize per-channel captions, attach media, and submit for team approval or schedule publishing.",
  },
  {
    id: "ai-studio",
    target: '[data-tour="nav-ai-studio"]',
    title: "AI Studio",
    description:
      "Generate on-brand captions, hashtags, CTAs, and campaign visuals powered by Gemini or OpenAI.",
  },
  {
    id: "themes",
    target: '[data-tour="theme-switcher"]',
    title: "Switch Themes Anytime",
    description:
      "Choose between Light, Dark (n8n), Glass (Experimental), or transparent-black iOS Backdrop right from the top bar.",
  },
  {
    id: "command",
    target: '[data-tour="command-palette"]',
    title: "Quick Jump (Ctrl+K)",
    description:
      "Press Ctrl+K from anywhere to jump to any page instantly. You can replay this tour anytime from the help button or Overview.",
  },
];

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function ProductTour() {
  const { isOpen, stepIndex, closeTour, setStepIndex } = useProductTour();
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);

  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0]!;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const progressValue = ((stepIndex + 1) / TOUR_STEPS.length) * 100;

  useEffect(() => {
    if (!isOpen) return;

    const updateRect = () => {
      if (!step.target) {
        setTargetRect(null);
        return;
      }
      const el = document.querySelector(step.target);
      if (!el) {
        setTargetRect(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        setTargetRect(null);
        return;
      }
      setTargetRect({
        top: rect.top - 4,
        left: rect.left - 4,
        width: rect.width + 8,
        height: rect.height + 8,
      });
    };

    updateRect();
    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, true);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeTour(true);
      if (e.key === "ArrowRight" && !isLast) setStepIndex(stepIndex + 1);
      if (e.key === "ArrowLeft" && !isFirst) setStepIndex(stepIndex - 1);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, step.target, stepIndex, isFirst, isLast, closeTour, setStepIndex]);

  if (!isOpen) return null;

  const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
  const vh = typeof window !== "undefined" ? window.innerHeight : 900;
  const cardWidth = Math.min(380, vw - 32);

  let cardStyle: React.CSSProperties;
  if (targetRect && vw >= 640) {
    const preferRight = targetRect.left + targetRect.width + cardWidth + 24 < vw;
    const left = preferRight
      ? targetRect.left + targetRect.width + 16
      : Math.max(16, Math.min(targetRect.left, vw - cardWidth - 16));
    const top = preferRight
      ? Math.max(16, Math.min(targetRect.top, vh - 260))
      : targetRect.top + targetRect.height + 14 + 240 < vh
        ? targetRect.top + targetRect.height + 14
        : Math.max(16, targetRect.top - 240);
    cardStyle = { top, left, width: cardWidth };
  } else {
    cardStyle = {
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      width: cardWidth,
    };
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Product tour: ${step.title}`}
      className="fixed inset-0 z-50"
    >
      {/* Dimmed backdrop or spotlight cutout */}
      {targetRect ? (
        <div
          aria-hidden="true"
          onClick={() => closeTour(true)}
          className="fixed rounded-lg ring-2 ring-primary transition-all duration-200"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.65)",
          }}
        />
      ) : (
        <div
          aria-hidden="true"
          onClick={() => closeTour(true)}
          className="fixed inset-0 bg-black/65 backdrop-blur-xs"
        />
      )}

      {/* Tour Popover Card */}
      <Card
        style={cardStyle}
        className="fixed z-50 border-primary/30 shadow-2xl transition-all duration-200"
      >
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="accent" className="gap-1">
              <Sparkles className="h-3 w-3 text-primary" aria-hidden="true" />
              <span>
                Step {stepIndex + 1} of {TOUR_STEPS.length}
              </span>
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close product tour"
              onClick={() => closeTour(true)}
              className="h-7 w-7"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <CardTitle className="mt-2 text-base">{step.title}</CardTitle>
        </CardHeader>

        <CardContent className="space-y-3 pb-4">
          <p className="text-sm leading-relaxed text-muted-foreground">{step.description}</p>
          <Progress value={progressValue} className="h-1.5" />
        </CardContent>

        <CardFooter className="flex items-center justify-between gap-2 pt-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => closeTour(true)}
            className="text-xs text-muted-foreground"
          >
            Skip
          </Button>
          <div className="flex items-center gap-2">
            {!isFirst ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStepIndex(stepIndex - 1)}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (isLast) {
                  closeTour(true);
                } else {
                  setStepIndex(stepIndex + 1);
                }
              }}
            >
              {isLast ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Finish</span>
                </>
              ) : (
                <>
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
