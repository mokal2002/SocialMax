import { ImageIcon, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useInView } from "../hooks/useInView";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { GradientText } from "../ui/GradientText";
import { Reveal } from "../ui/Reveal";

const GENERATED_CAPTION =
  "Meet SocialMax — draft brand-voice posts, validate every channel rule, and schedule across platforms in one calm workspace.";
const GENERATED_HASHTAGS = ["#SocialMax", "#ContentOps", "#MultiTenant", "#CreatorWorkflow"];

export function AiShowcase() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { threshold: 0.25 });
  const reduced = useReducedMotion();
  const [charIndex, setCharIndex] = useState(reduced ? GENERATED_CAPTION.length : 0);
  const [imageReady, setImageReady] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setCharIndex(GENERATED_CAPTION.length);
      setImageReady(true);
      return;
    }
    if (!inView) return;

    const timer = window.setInterval(() => {
      setCharIndex((prev) => {
        if (prev >= GENERATED_CAPTION.length) {
          window.clearInterval(timer);
          setImageReady(true);
          return prev;
        }
        return prev + 2;
      });
    }, 24);

    return () => window.clearInterval(timer);
  }, [inView, reduced]);

  const typedText = GENERATED_CAPTION.slice(0, charIndex);
  const doneTyping = charIndex >= GENERATED_CAPTION.length;

  return (
    <section id="ai-studio" ref={ref} className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-widest text-[#FF6A1A] uppercase">
              AI Studio &amp; Composer Assistant
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              Copy that sounds like <GradientText>your brand.</GradientText>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/68 sm:text-base">
              Generate captions, hashtags, CTAs, translations, and per-platform variants without
              leaving your draft—automatically guided by your workspace brand voice.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["Caption + Hashtags", "Rewrite & Shorten", "Change Tone", "Translate"].map(
                (action) => (
                  <span
                    key={action}
                    className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80"
                  >
                    {action}
                  </span>
                ),
              )}
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-7">
            <div className="marketing-glass rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2 text-xs font-medium text-white/80">
                  <Sparkles className="h-4 w-4 text-[#FF6A1A]" aria-hidden="true" />
                  <span>AI Assistant Output</span>
                </div>
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] text-white/65">
                  Preview
                </span>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-12">
                {/* Typing Caption + Popping Hashtags */}
                <div className="rounded-xl border border-white/10 bg-[#05030A]/80 p-4 sm:col-span-7">
                  <div className="text-[11px] font-semibold tracking-wider text-white/45 uppercase">
                    Generated Caption
                  </div>
                  <p className="mt-2 min-h-[84px] text-sm leading-relaxed text-white/90">
                    {typedText}
                    {!doneTyping ? (
                      <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-[#FF6A1A] align-middle" />
                    ) : null}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {GENERATED_HASHTAGS.map((tag, idx) => (
                      <motion.span
                        key={tag}
                        initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.85 }}
                        animate={
                          doneTyping ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.85 }
                        }
                        transition={{ duration: 0.25, delay: reduced ? 0 : idx * 0.06 }}
                        className="rounded-full border border-[#8B3DFF]/35 bg-[#8B3DFF]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#B26BFF]"
                      >
                        {tag}
                      </motion.span>
                    ))}
                  </div>
                </div>

                {/* Image Shimmer -> Gradient Artwork */}
                <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#05030A]/80 p-4 sm:col-span-5">
                  <div className="flex items-center justify-between text-[11px] text-white/55">
                    <span>Visual Concept</span>
                    <ImageIcon className="h-3.5 w-3.5 text-[#B26BFF]" aria-hidden="true" />
                  </div>
                  <div className="relative mt-3 h-32 overflow-hidden rounded-lg border border-white/10">
                    {!imageReady ? (
                      <div className="h-full w-full animate-pulse bg-gradient-to-br from-white/5 via-white/15 to-white/5" />
                    ) : (
                      <motion.div
                        initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 1.05 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.6 }}
                        className="flex h-full w-full items-end p-3"
                        style={{
                          backgroundImage:
                            "radial-gradient(circle at 20% 20%, #FF6A1A 0%, transparent 55%), radial-gradient(circle at 80% 80%, #8B3DFF 0%, transparent 60%), linear-gradient(135deg, #120822 0%, #240B36 50%, #05030A 100%)",
                        }}
                      >
                        <span className="rounded-md bg-black/50 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                          1:1 · Brand Artwork
                        </span>
                      </motion.div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
