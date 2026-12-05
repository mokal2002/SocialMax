import { motion } from "motion/react";
import { useReducedMotion } from "../hooks/useReducedMotion";

export default function HeroBackground() {
  const reduced = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0E0918]"
    >
      {/* Subtle static fine dot grid fading toward edges (n8n-inspired canvas feel) */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage: "radial-gradient(rgba(255, 255, 255, 0.16) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          maskImage: "radial-gradient(ellipse 75% 65% at 50% 45%, #000 20%, transparent 90%)",
          WebkitMaskImage: "radial-gradient(ellipse 75% 65% at 50% 45%, #000 20%, transparent 90%)",
        }}
      />

      {/* Primary n8n coral-orange & rose ambient glow */}
      <motion.div
        animate={
          reduced
            ? undefined
            : {
                opacity: [0.5, 0.68, 0.5],
                scale: [1, 1.04, 1],
              }
        }
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute left-1/2 top-[34%] h-[520px] w-[880px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(55% 55% at 42% 48%, rgba(255, 109, 90, 0.28) 0%, rgba(234, 75, 113, 0.18) 42%, rgba(91, 70, 232, 0.16) 72%, rgba(14, 9, 24, 0) 100%)",
          filter: "blur(64px)",
        }}
      />

      {/* Secondary deep indigo-violet depth wash */}
      <motion.div
        animate={
          reduced
            ? undefined
            : {
                opacity: [0.42, 0.58, 0.42],
                scale: [1.02, 0.98, 1.02],
              }
        }
        transition={{
          duration: 13,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute left-1/2 top-[62%] h-[480px] w-[960px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(60% 55% at 58% 50%, rgba(91, 70, 232, 0.28) 0%, rgba(255, 109, 90, 0.12) 55%, rgba(14, 9, 24, 0) 100%)",
          filter: "blur(72px)",
        }}
      />

      {/* Soft outer vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(90% 80% at 50% 45%, transparent 50%, rgba(14, 9, 24, 0.92) 100%)",
        }}
      />
    </div>
  );
}
