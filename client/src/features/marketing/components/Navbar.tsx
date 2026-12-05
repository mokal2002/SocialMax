import { Sparkles } from "lucide-react";
import { motion, useScroll, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { GlowButton } from "../ui/GlowButton";
import { MagneticButton } from "../ui/MagneticButton";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-all duration-300",
        scrolled
          ? "border-b border-white/10 bg-[#05030A]/85 shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl"
          : "border-b border-transparent bg-[#05030A]/40 backdrop-blur-md",
      )}
    >
      {/* Top neon scroll-progress bar */}
      <motion.div
        aria-hidden="true"
        style={{
          scaleX,
          transformOrigin: "0% 50%",
          backgroundImage: "linear-gradient(90deg, #FF6A1A 0%, #FF2E4D 50%, #8B3DFF 100%)",
        }}
        className="h-[2px] w-full"
      />

      <div
        className={cn(
          "mx-auto flex w-full max-w-7xl items-center justify-between px-4 transition-all duration-300 sm:px-6 lg:px-8",
          scrolled ? "h-14" : "h-[72px]",
        )}
      >
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A1A]"
        >
          <span
            className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white shadow-[0_0_20px_rgba(139,61,255,0.5)]"
            style={{
              backgroundImage: "linear-gradient(135deg, #FF6A1A 0%, #FF2E4D 50%, #8B3DFF 100%)",
            }}
          >
            SM
          </span>
          <span className="marketing-display text-lg font-semibold tracking-tight text-white">
            SocialMax
          </span>
        </Link>

        <MagneticButton>
          <GlowButton to="/register" size="sm">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Register</span>
          </GlowButton>
        </MagneticButton>
      </div>
    </header>
  );
}
