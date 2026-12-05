import { useMouse } from "../hooks/useMouse";
import { useReducedMotion } from "../hooks/useReducedMotion";

export default function HeroBackground() {
  const reduced = useReducedMotion();
  const mouse = useMouse(reduced);

  const offsetX = reduced ? 0 : mouse.normalizedX * 18;
  const offsetY = reduced ? 0 : mouse.normalizedY * 14;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-black"
    >
      {/* Stitch-style luminous curved aurora sphere */}
      <div
        className="absolute left-1/2 top-[52%] h-[780px] w-[1120px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-500 ease-out sm:h-[860px] sm:w-[1260px]"
        style={{
          transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`,
          background:
            "radial-gradient(62% 58% at 54% 48%, rgba(28, 33, 128, 0.92) 0%, rgba(74, 58, 178, 0.78) 38%, rgba(92, 168, 224, 0.56) 62%, rgba(92, 225, 214, 0.34) 76%, rgba(0, 0, 0, 0) 100%)",
          filter: "blur(36px)",
        }}
      />

      {/* Crisp bright crescent rim on the right & bottom-right arc */}
      <div
        className="absolute left-1/2 top-[53%] h-[640px] w-[960px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-85 transition-transform duration-700 ease-out sm:h-[720px] sm:w-[1080px]"
        style={{
          transform: `translate(calc(-50% + ${offsetX * 0.6}px), calc(-50% + ${offsetY * 0.6}px))`,
          background:
            "radial-gradient(closest-side, rgba(11, 10, 30, 0.88) 72%, rgba(124, 114, 245, 0.35) 89%, rgba(145, 226, 245, 0.45) 95%, rgba(0, 0, 0, 0) 100%)",
          boxShadow: "0 0 90px 12px rgba(99, 134, 255, 0.28)",
        }}
      />

      {/* Bottom cyan-teal ambient wash */}
      <div
        className="absolute inset-x-0 bottom-[-120px] mx-auto h-[380px] max-w-[1180px] opacity-75"
        style={{
          background:
            "radial-gradient(58% 70% at 50% 60%, rgba(86, 194, 206, 0.34) 0%, rgba(54, 88, 168, 0.24) 45%, rgba(0, 0, 0, 0) 100%)",
          filter: "blur(48px)",
        }}
      />

      {/* Signature Stitch dot-matrix halftone pattern on the right arc & outer edges */}
      <div
        className="absolute inset-0 opacity-90"
        style={{
          backgroundImage: "radial-gradient(rgba(220, 228, 255, 0.42) 1.25px, transparent 1.25px)",
          backgroundSize: "14px 14px",
          maskImage:
            "radial-gradient(ellipse 36% 42% at 77% 58%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 45%, transparent 78%), radial-gradient(ellipse 45% 45% at 24% 40%, rgba(0,0,0,0.28) 0%, transparent 70%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 36% 42% at 77% 58%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 45%, transparent 78%)",
        }}
      />

      {/* Soft top & outer black vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(85% 75% at 50% 50%, transparent 55%, rgba(0, 0, 0, 0.88) 100%)",
        }}
      />
    </div>
  );
}
