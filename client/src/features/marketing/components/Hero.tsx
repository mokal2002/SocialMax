import { ArrowRight, CalendarDays, CheckCircle2, Send, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { HERO_COPY } from "../config/copy";
import { useMouse } from "../hooks/useMouse";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { GlowButton } from "../ui/GlowButton";
import { GradientText } from "../ui/GradientText";
import { MagneticButton } from "../ui/MagneticButton";
import { TiltCard } from "../ui/TiltCard";

const HeroBackground = lazy(() => import("./HeroBackground"));

export function Hero() {
  const reduced = useReducedMotion();
  const mouse = useMouse(reduced);
  const leadWords = HERO_COPY.headlineLead.split(" ");

  const parallaxX = reduced ? 0 : mouse.normalizedX * 14;
  const parallaxY = reduced ? 0 : mouse.normalizedY * 10;

  return (
    <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28 lg:pt-28 lg:pb-32">
      <Suspense fallback={null}>
        <HeroBackground />
      </Suspense>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          {/* Eyebrow pill */}
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-white/85 backdrop-blur-md"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FF6A1A]" aria-hidden="true" />
            <span>{HERO_COPY.eyebrow}</span>
          </motion.div>

          {/* Word-by-word headline reveal */}
          <h1
            className="font-semibold tracking-tight text-white"
            style={{ fontSize: "clamp(48px, 6.8vw, 88px)", lineHeight: 1.02 }}
          >
            <span className="inline-flex flex-wrap justify-center gap-x-[0.26em]">
              {leadWords.map((word, idx) => (
                <motion.span
                  key={`${word}-${idx}`}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{
                    duration: 0.4,
                    delay: reduced ? 0 : idx * 0.055,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="inline-block"
                >
                  {word}
                </motion.span>
              ))}
            </span>
            <motion.span
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.5, delay: reduced ? 0 : 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="mt-1 block"
            >
              <GradientText>{HERO_COPY.headlineHighlight}</GradientText>
            </motion.span>
          </h1>

          <motion.p
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: reduced ? 0 : 0.48 }}
            className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/72 sm:text-lg"
          >
            {HERO_COPY.subcopy}
          </motion.p>

          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: reduced ? 0 : 0.58 }}
            className="mt-9 flex flex-wrap items-center justify-center gap-4"
          >
            <MagneticButton>
              <GlowButton to="/register" size="lg">
                <span>{HERO_COPY.primaryCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </GlowButton>
            </MagneticButton>
            <Link
              to="/login"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-7 text-sm font-medium text-white/90 backdrop-blur-md transition-all hover:border-white/30 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A1A]"
            >
              Sign in
            </Link>
          </motion.div>
        </div>

        {/* Floating Product Mockup (JSX Composer + Calendar UI) */}
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: reduced ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto mt-16 max-w-5xl"
        >
          {/* Floating Parallax Glass Chips */}
          <div
            style={{
              transform: `translate3d(${parallaxX * 0.9}px, ${parallaxY * 0.9}px, 0)`,
            }}
            className="marketing-glass absolute -top-5 -left-2 z-20 hidden items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-white transition-transform duration-150 md:inline-flex lg:-left-6"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FF6A1A]" aria-hidden="true" />
            <span>AI caption ready</span>
          </div>

          <div
            style={{
              transform: `translate3d(${-parallaxX * 0.8}px, ${parallaxY * 1.1}px, 0)`,
            }}
            className="marketing-glass absolute -top-4 right-2 z-20 hidden items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-white transition-transform duration-150 md:inline-flex lg:-right-5"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>Approved</span>
          </div>

          <div
            style={{
              transform: `translate3d(${parallaxX * 0.6}px, ${-parallaxY * 0.8}px, 0)`,
            }}
            className="marketing-glass absolute -bottom-5 right-6 z-20 hidden items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-white transition-transform duration-150 md:inline-flex"
          >
            <CalendarDays className="h-3.5 w-3.5 text-[#B26BFF]" aria-hidden="true" />
            <span>Scheduled · 10:00 UTC</span>
          </div>

          <TiltCard maxTiltDeg={6}>
            <div className="marketing-glass relative overflow-hidden rounded-2xl p-4 sm:p-6">
              {/* Top window chrome */}
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FF2E4D]/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FF6A1A]/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#8B3DFF]/80" />
                  <span className="ml-2 text-xs font-medium text-white/60">
                    SocialMax Workspace · Composer
                  </span>
                </div>
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-white/70">
                  Preview
                </span>
              </div>

              {/* Inner Composer + Calendar Mockup Grid */}
              <div className="grid gap-4 lg:grid-cols-12">
                {/* Composer Editor Preview */}
                <div className="rounded-xl border border-white/10 bg-[#0B0614]/80 p-4 text-left lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold tracking-wider text-white/50 uppercase">
                      Multi-Platform Draft
                    </span>
                    <div className="flex gap-1.5">
                      {["Instagram", "LinkedIn", "X"].map((ch) => (
                        <span
                          key={ch}
                          className="rounded-md border border-[#8B3DFF]/40 bg-[#8B3DFF]/15 px-2 py-0.5 text-[11px] font-medium text-white"
                        >
                          {ch}
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-white/85">
                    Shipping our Q4 workflow update today — draft with brand voice, route through
                    team approval, and publish across channels from one calm workspace.
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {["#ProductLaunch", "#SocialOps", "#Workflow"].map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-[#B26BFF]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="text-xs text-white/50">162 / 2,200 characters</span>
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-white"
                      style={{
                        backgroundImage:
                          "linear-gradient(135deg, #FF6A1A 0%, #FF2E4D 50%, #8B3DFF 100%)",
                      }}
                    >
                      <Send className="h-3 w-3" aria-hidden="true" />
                      <span>Schedule Post</span>
                    </span>
                  </div>
                </div>

                {/* Mini Calendar Preview */}
                <div className="rounded-xl border border-white/10 bg-[#0B0614]/80 p-4 text-left lg:col-span-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wider text-white/50 uppercase">
                      Content Calendar
                    </span>
                    <span className="text-[11px] text-white/60">UTC</span>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {[
                      {
                        day: "Tue · 10:00",
                        title: "Q4 Release Announcement",
                        status: "Scheduled",
                        color: "bg-[#8B3DFF]/20 text-[#B26BFF] border-[#8B3DFF]/40",
                      },
                      {
                        day: "Thu · 14:30",
                        title: "Customer Workflow Guide",
                        status: "Approved",
                        color: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
                      },
                      {
                        day: "Fri · 09:00",
                        title: "Weekly Product Recap",
                        status: "Awaiting Review",
                        color: "bg-[#FF6A1A]/15 text-[#FF6A1A] border-[#FF6A1A]/35",
                      },
                    ].map((item) => (
                      <div
                        key={item.title}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-white/[0.03] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-white">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-white/50">{item.day}</div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${item.color}`}
                        >
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </TiltCard>
        </motion.div>
      </div>
    </section>
  );
}
