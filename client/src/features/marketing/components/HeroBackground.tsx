import { useEffect, useRef } from "react";
import { useMouse } from "../hooks/useMouse";
import { useReducedMotion } from "../hooks/useReducedMotion";

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
}

const NEON_PALETTE = [
  "#FFAE1A", // neon yellow-amber
  "#FF6A1A", // neon orange
  "#FF2E4D", // neon red
  "#8B3DFF", // neon purple
  "#B26BFF", // neon violet
];

export default function HeroBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const mouse = useMouse(reduced);

  useEffect(() => {
    if (reduced || typeof window === "undefined") return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = container.clientWidth || window.innerWidth || 1440;
    let height = container.clientHeight || window.innerHeight || 900;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!container || !canvas) return;
      width = container.clientWidth || window.innerWidth || 1440;
      height = container.clientHeight || window.innerHeight || 900;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const sparks: Spark[] = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      size: 1.4 + Math.random() * 2.2,
      color: NEON_PALETTE[i % NEON_PALETTE.length]!,
      alpha: 0.35 + Math.random() * 0.45,
    }));

    let targetX = width * 0.62;
    let targetY = height * 0.48;
    let smoothX = targetX;
    let smoothY = targetY;
    let pointerActive = false;
    let t = 0;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;
      pointerActive = true;
    };

    const onPointerLeave = () => {
      pointerActive = false;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("resize", resize);

    const draw = () => {
      t += 0.012;
      if (!pointerActive) {
        targetX = width * 0.58 + Math.cos(t * 0.9) * (width * 0.12);
        targetY = height * 0.48 + Math.sin(t * 0.7) * (height * 0.1);
      }

      smoothX += (targetX - smoothX) * 0.085;
      smoothY += (targetY - smoothY) * 0.085;

      ctx.clearRect(0, 0, width, height);

      // 1. Cursor-reactive neon aurora spotlight (red -> yellow-orange -> purple)
      const cursorGlow = ctx.createRadialGradient(
        smoothX,
        smoothY,
        12,
        smoothX,
        smoothY,
        Math.max(width, height) * 0.36,
      );
      cursorGlow.addColorStop(0, "rgba(255, 174, 26, 0.28)");
      cursorGlow.addColorStop(0.28, "rgba(255, 46, 77, 0.22)");
      cursorGlow.addColorStop(0.62, "rgba(139, 61, 255, 0.16)");
      cursorGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = cursorGlow;
      ctx.fillRect(0, 0, width, height);

      // 2. Interactive Stitch dot-matrix grid illuminated by cursor & right-arc orb
      const spacing = 18;
      const orbX = width * 0.74;
      const orbY = height * 0.54;
      const cols = Math.ceil(width / spacing);
      const rows = Math.ceil(height / spacing);

      for (let r = 0; r <= rows; r++) {
        const py = r * spacing;
        for (let c = 0; c <= cols; c++) {
          const px = c * spacing;
          const distCursor = Math.hypot(px - smoothX, py - smoothY);
          const distOrb = Math.hypot(px - orbX, py - orbY);

          const cursorInfluence = Math.max(0, 1 - distCursor / 240);
          const orbInfluence = Math.max(0, 1 - distOrb / 360) * 0.55;
          const energy = Math.min(1, cursorInfluence + orbInfluence);

          if (energy < 0.06) continue;

          const dotRadius = 1 + energy * 1.9;
          if (cursorInfluence > 0.45) {
            ctx.fillStyle = `rgba(255, 184, 48, ${(0.22 + energy * 0.65).toFixed(2)})`;
          } else if (cursorInfluence > 0.15) {
            ctx.fillStyle = `rgba(255, 46, 77, ${(0.18 + energy * 0.55).toFixed(2)})`;
          } else {
            ctx.fillStyle = `rgba(178, 107, 255, ${(0.12 + energy * 0.45).toFixed(2)})`;
          }

          ctx.beginPath();
          ctx.arc(px, py, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Interactive neon sparks reacting to cursor wake
      for (const s of sparks) {
        const dx = smoothX - s.x;
        const dy = smoothY - s.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 220 && dist > 8) {
          const force = (1 - dist / 220) * 0.045;
          s.vx += (dx / dist) * force - (dy / dist) * force * 0.55;
          s.vy += (dy / dist) * force + (dx / dist) * force * 0.55;
        }

        s.vx *= 0.985;
        s.vy *= 0.985;
        s.x += s.vx;
        s.y += s.vy;

        if (s.x < -10) s.x = width + 10;
        if (s.x > width + 10) s.x = -10;
        if (s.y < -10) s.y = height + 10;
        if (s.y > height + 10) s.y = -10;

        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", resize);
    };
  }, [reduced]);

  const offsetX = reduced ? 0 : mouse.normalizedX * 26;
  const offsetY = reduced ? 0 : mouse.normalizedY * 20;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-black"
    >
      {/* Neon Purple + Red + Yellow/Orange curved aurora sphere */}
      <div
        className="absolute left-1/2 top-[52%] h-[780px] w-[1120px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-300 ease-out sm:h-[880px] sm:w-[1280px]"
        style={{
          transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`,
          background:
            "radial-gradient(62% 58% at 54% 48%, rgba(139, 61, 255, 0.72) 0%, rgba(255, 46, 77, 0.54) 40%, rgba(255, 174, 26, 0.36) 66%, rgba(139, 61, 255, 0.14) 82%, rgba(0, 0, 0, 0) 100%)",
          filter: "blur(42px)",
        }}
      />

      {/* Crisp neon crescent rim on the right & bottom-right arc */}
      <div
        className="absolute left-1/2 top-[53%] h-[640px] w-[960px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-90 transition-transform duration-500 ease-out sm:h-[720px] sm:w-[1080px]"
        style={{
          transform: `translate(calc(-50% + ${offsetX * 0.65}px), calc(-50% + ${offsetY * 0.65}px))`,
          background:
            "radial-gradient(closest-side, rgba(10, 6, 18, 0.88) 72%, rgba(255, 46, 77, 0.42) 89%, rgba(255, 174, 26, 0.46) 95%, rgba(0, 0, 0, 0) 100%)",
          boxShadow: "0 0 110px 14px rgba(139, 61, 255, 0.32)",
        }}
      />

      {/* Interactive HTML5 canvas for cursor-reactive dot matrix, neon spotlight & sparks */}
      {!reduced && <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />}

      {/* Soft outer black vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(85% 75% at 50% 50%, transparent 55%, rgba(0, 0, 0, 0.86) 100%)",
        }}
      />
    </div>
  );
}
