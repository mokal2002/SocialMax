import { useEffect, useRef, useState } from "react";
import { useInView } from "../hooks/useInView";
import { useReducedMotion } from "../hooks/useReducedMotion";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
}

const NEON_COLORS = ["#FF6A1A", "#FF2E4D", "#8B3DFF", "#B26BFF", "#FFFFFF"];

export default function HeroBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(containerRef, { threshold: 0.02 });
  const reduced = useReducedMotion();
  const [enableCanvas, setEnableCanvas] = useState(false);

  useEffect(() => {
    if (reduced || typeof window === "undefined") {
      setEnableCanvas(false);
      return;
    }
    const isMobile = window.innerWidth < 768;
    const isLowPower =
      typeof navigator !== "undefined" &&
      typeof navigator.hardwareConcurrency === "number" &&
      navigator.hardwareConcurrency <= 2;
    setEnableCanvas(!isMobile && !isLowPower);
  }, [reduced]);

  useEffect(() => {
    if (!enableCanvas || !inView) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = container.clientWidth || 1200;
    let height = container.clientHeight || 720;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!container || !canvas) return;
      width = container.clientWidth || 1200;
      height = container.clientHeight || 720;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: Particle[] = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      radius: 1.5 + Math.random() * 2.5,
      color: NEON_COLORS[i % NEON_COLORS.length]!,
      alpha: 0.25 + Math.random() * 0.45,
    }));

    let mouseX = width * 0.5;
    let mouseY = height * 0.35;
    let hasMouse = false;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
      hasMouse = true;
    };

    const draw = () => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(draw);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (hasMouse) {
          const dx = mouseX - p.x;
          const dy = mouseY - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 220 && dist > 1) {
            p.vx += (dx / dist) * 0.014;
            p.vy += (dy / dist) * 0.014;
          }
        }

        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove, { passive: true });
    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      window.cancelAnimationFrame(rafId);
    };
  }, [enableCanvas, inView]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Subtle architectural grid & noise */}
      <div className="marketing-grid-bg absolute inset-0 opacity-80" />
      <div className="marketing-noise absolute inset-0" />

      {/* Stitch-style soft aurora gradient blobs */}
      <div
        className="absolute -top-36 left-[12%] h-[420px] w-[420px] rounded-full opacity-35 blur-[120px]"
        style={{ background: "radial-gradient(circle, #FF6A1A 0%, transparent 70%)" }}
      />
      <div
        className="absolute -top-24 right-[10%] h-[460px] w-[460px] rounded-full opacity-35 blur-[130px]"
        style={{ background: "radial-gradient(circle, #8B3DFF 0%, transparent 70%)" }}
      />
      <div
        className="absolute top-[38%] left-1/2 h-[340px] w-[520px] -translate-x-1/2 rounded-full opacity-25 blur-[120px]"
        style={{ background: "radial-gradient(circle, #FF2E4D 0%, transparent 72%)" }}
      />

      {enableCanvas ? <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" /> : null}
    </div>
  );
}
