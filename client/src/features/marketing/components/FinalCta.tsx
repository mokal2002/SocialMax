import { ArrowRight } from "lucide-react";
import { useMouse } from "../hooks/useMouse";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { GlowButton } from "../ui/GlowButton";
import { GradientText } from "../ui/GradientText";
import { MagneticButton } from "../ui/MagneticButton";
import { Reveal } from "../ui/Reveal";

export function FinalCta() {
  const reduced = useReducedMotion();
  const mouse = useMouse(reduced);

  const driftX = reduced ? 0 : mouse.normalizedX * 22;
  const driftY = reduced ? 0 : mouse.normalizedY * 16;

  return (
    <section className="relative overflow-hidden py-24 sm:py-32">
      <div
        aria-hidden="true"
        style={{ transform: `translate3d(${driftX}px, ${driftY}px, 0)` }}
        className="pointer-events-none absolute top-1/2 left-1/3 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF6A1A]/20 blur-[120px] transition-transform duration-300"
      />
      <div
        aria-hidden="true"
        style={{ transform: `translate3d(${-driftX}px, ${-driftY}px, 0)` }}
        className="pointer-events-none absolute top-1/2 right-1/4 h-80 w-80 -translate-y-1/2 rounded-full bg-[#8B3DFF]/25 blur-[130px] transition-transform duration-300"
      />

      <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <Reveal>
          <h2 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl">
            Ready for a calmer <GradientText>social workflow?</GradientText>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base text-white/70">
            Create your workspace in seconds and bring AI drafting, approvals, scheduling, and
            analytics together.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <MagneticButton>
              <GlowButton to="/register" size="lg">
                <span>Register free</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </GlowButton>
            </MagneticButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
