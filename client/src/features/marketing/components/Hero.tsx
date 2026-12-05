import { ArrowRight, ArrowUp, Paperclip, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useReducedMotion } from "../hooks/useReducedMotion";

const HeroBackground = lazy(() => import("./HeroBackground"));

export function Hero() {
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState("");

  const persistPrompt = () => {
    const trimmed = prompt.trim();
    if (trimmed && typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem("socialmax-pending-prompt", trimmed);
      } catch {
        // ignore storage quota errors
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    persistPrompt();
    navigate("/register");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      persistPrompt();
      navigate("/register");
    }
  };

  return (
    <section className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#0E0918] px-4 pt-20 pb-10 sm:px-6">
      <Suspense fallback={null}>
        <HeroBackground />
      </Suspense>

      <div className="relative z-10 mx-auto flex w-full max-w-[740px] flex-col items-center text-center">
        {/* Clean 2-line Stitch-inspired headline */}
        <motion.h1
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="marketing-display font-medium tracking-[-0.03em] text-white"
          style={{ fontSize: "clamp(40px, 5.6vw, 68px)", lineHeight: 1.06 }}
        >
          Create at the
          <br />
          speed of AI
        </motion.h1>

        {/* Short 1-line subtitle */}
        <motion.p
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: reduced ? 0 : 0.08 }}
          className="mt-4 max-w-xl text-sm font-normal text-white/75 sm:text-base"
        >
          Transform ideas into scheduled posts, captions, and campaigns for every platform
        </motion.p>

        {/* Interactive Stitch-style Glass Prompt Card */}
        <motion.form
          onSubmit={handleSubmit}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: reduced ? 0 : 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 w-full max-w-[640px] rounded-[24px] border border-white/12 bg-gradient-to-b from-[#1A1329]/90 via-[#171124]/88 to-[#221936]/82 p-4 text-left shadow-[0_24px_70px_rgba(0,0,0,0.55),0_0_60px_rgba(255,109,90,0.08)] backdrop-blur-2xl sm:p-5"
        >
          <label htmlFor="hero-prompt-input" className="sr-only">
            Describe your campaign or post
          </label>
          <textarea
            id="hero-prompt-input"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your campaign or post"
            className="w-full resize-none bg-transparent text-base text-white placeholder:text-white/55 focus:outline-none sm:text-[17px]"
          />

          <div className="mt-3 flex items-center justify-between gap-3 pt-2">
            <Link
              to="/register"
              onClick={persistPrompt}
              aria-label="Attach media in SocialMax"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/65 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <Paperclip className="h-4 w-4" aria-hidden="true" />
            </Link>

            <div className="flex items-center gap-2">
              <Link
                to="/register"
                onClick={persistPrompt}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/50 px-3 py-1.5 text-xs font-medium text-white/90 transition-colors hover:border-white/25 hover:bg-black/75"
              >
                <span>SocialMax Agent</span>
                <span className="text-[10px] font-semibold tracking-wide text-[#FF6D5A]">NEW</span>
              </Link>

              <Link
                to="/register"
                onClick={persistPrompt}
                aria-label="Generate with AI"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </Link>

              <button
                type="submit"
                aria-label="Start creating in SocialMax"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FF6D5A] text-white shadow-[0_0_20px_rgba(255,109,90,0.4)] transition-all hover:bg-[#ff7f6e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6D5A]"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.form>

        {/* Bottom subtle announcement pill matching Stitch */}
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: reduced ? 0 : 0.22 }}
          className="mt-6"
        >
          <Link
            to="/register"
            className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-full border border-white/12 bg-white/[0.06] px-4 py-2 text-xs backdrop-blur-md transition-colors hover:border-white/25 hover:bg-white/[0.1]"
          >
            <span className="font-medium text-white">SocialMax Studio</span>
            <span className="text-white/60">
              Generate captions, visuals, and schedules in seconds.
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-white">
              Try it <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </span>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
