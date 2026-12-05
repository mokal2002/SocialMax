import { CheckCircle2, Layers, Send, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { HOW_IT_WORKS_STEPS } from "../config/features";
import { GradientText } from "../ui/GradientText";
import { Reveal } from "../ui/Reveal";

export function HowItWorks() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeStep = HOW_IT_WORKS_STEPS[activeIndex] ?? HOW_IT_WORKS_STEPS[0];

  return (
    <section className="relative border-y border-white/10 bg-[#0B0614]/50 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-semibold tracking-widest text-[#B26BFF] uppercase">
            How It Works
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            From idea to published in <GradientText>four calm steps.</GradientText>
          </h2>
        </Reveal>

        <div className="mt-12 grid items-start gap-10 lg:grid-cols-12">
          {/* Left: Interactive / Scroll-Triggered Steps */}
          <div className="space-y-4 lg:col-span-6">
            {HOW_IT_WORKS_STEPS.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <motion.button
                  key={item.step}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  onViewportEnter={() => setActiveIndex(idx)}
                  viewport={{ amount: 0.6 }}
                  className={`w-full rounded-2xl border p-5 text-left transition-all duration-300 ${
                    isActive
                      ? "marketing-glass border-[#FF6A1A]/50 shadow-[0_0_32px_-8px_rgba(255,106,26,0.35)]"
                      : "border-white/10 bg-white/[0.02] hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold tracking-wider text-[#FF6A1A]">
                      STEP {item.step}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-white/65">
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-semibold text-white">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/68">{item.description}</p>
                </motion.button>
              );
            })}
          </div>

          {/* Right: Sticky Morphing Preview */}
          <div className="lg:sticky lg:top-24 lg:col-span-6">
            <div className="marketing-glass relative overflow-hidden rounded-2xl p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <span className="text-xs font-semibold tracking-wider text-white/60 uppercase">
                  Step {activeStep.step} · Live Workflow
                </span>
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] text-white/70">
                  Preview
                </span>
              </div>

              <motion.div
                key={activeStep.step}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="mt-6 space-y-5"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
                    style={{
                      backgroundImage:
                        "linear-gradient(135deg, #FF6A1A 0%, #FF2E4D 50%, #8B3DFF 100%)",
                    }}
                  >
                    {activeIndex === 0 ? (
                      <Layers className="h-5 w-5" />
                    ) : activeIndex === 1 ? (
                      <Sparkles className="h-5 w-5" />
                    ) : activeIndex === 2 ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <Send className="h-5 w-5" />
                    )}
                  </span>
                  <div>
                    <div className="text-lg font-semibold text-white">{activeStep.title}</div>
                    <div className="text-xs text-[#B26BFF]">{activeStep.badge}</div>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#05030A]/80 p-4 text-sm leading-relaxed text-white/80">
                  {activeStep.description}
                </div>

                <div className="grid grid-cols-4 gap-2 pt-2">
                  {HOW_IT_WORKS_STEPS.map((s, i) => (
                    <div
                      key={s.step}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i <= activeIndex
                          ? "bg-gradient-to-r from-[#FF6A1A] via-[#FF2E4D] to-[#8B3DFF]"
                          : "bg-white/10"
                      }`}
                    />
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
