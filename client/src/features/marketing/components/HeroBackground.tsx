import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "../hooks/useReducedMotion";

interface GraphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export default function HeroBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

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

    const buildNodes = (w: number, h: number): GraphNode[] => {
      const count = Math.min(85, Math.max(40, Math.floor((w * h) / 17000)));
      return Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        radius: 1.4 + Math.random() * 1.2,
      }));
    };

    let nodes = buildNodes(width, height);

    const resize = () => {
      if (!container || !canvas) return;
      width = container.clientWidth || window.innerWidth || 1440;
      height = container.clientHeight || window.innerHeight || 900;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      nodes = buildNodes(width, height);
    };
    resize();

    let mouseX = -9999;
    let mouseY = -9999;
    let hasMouse = false;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
      hasMouse = true;
    };

    const onPointerLeave = () => {
      hasMouse = false;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("resize", resize);

    const nodeLinkDist = 135;
    const spiderDist = 190;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;
        n.x = Math.max(0, Math.min(width, n.x));
        n.y = Math.max(0, Math.min(height, n.y));
      }

      // 1. Dotted-graph connections between nearby nodes
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]!;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]!;
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < nodeLinkDist) {
            const alpha = (1 - dist / nodeLinkDist) * 0.22;
            ctx.strokeStyle = `rgba(168, 162, 184, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // 2. Mouse-tracking spiderweb lines from cursor to nearby nodes
      if (hasMouse) {
        for (const n of nodes) {
          const dist = Math.hypot(n.x - mouseX, n.y - mouseY);
          if (dist < spiderDist) {
            const strength = 1 - dist / spiderDist;
            ctx.strokeStyle = `rgba(255, 109, 90, ${(strength * 0.58).toFixed(3)})`;
            ctx.lineWidth = 0.8 + strength * 0.8;
            ctx.beginPath();
            ctx.moveTo(mouseX, mouseY);
            ctx.lineTo(n.x, n.y);
            ctx.stroke();
          }
        }
      }

      // 3. Draw graph dots (highlighting nodes caught in the spider radius)
      for (const n of nodes) {
        const dist = hasMouse ? Math.hypot(n.x - mouseX, n.y - mouseY) : Infinity;
        const nearMouse = dist < spiderDist;
        const strength = nearMouse ? 1 - dist / spiderDist : 0;

        ctx.fillStyle = nearMouse
          ? `rgba(255, 109, 90, ${(0.45 + strength * 0.55).toFixed(2)})`
          : "rgba(255, 255, 255, 0.28)";
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius + strength * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle anchor dot at cursor position
      if (hasMouse) {
        ctx.fillStyle = "rgba(255, 109, 90, 0.75)";
        ctx.beginPath();
        ctx.arc(mouseX, mouseY, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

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

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0E0918]"
    >
      {/* Subtle static fine dot grid fading toward edges */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: "radial-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          maskImage: "radial-gradient(ellipse 80% 70% at 50% 45%, #000 20%, transparent 92%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 50% 45%, #000 20%, transparent 92%)",
        }}
      />

      {/* Primary n8n coral-orange & rose ambient glow */}
      <motion.div
        animate={
          reduced
            ? undefined
            : {
                opacity: [0.46, 0.62, 0.46],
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
            "radial-gradient(55% 55% at 42% 48%, rgba(255, 109, 90, 0.25) 0%, rgba(234, 75, 113, 0.16) 42%, rgba(91, 70, 232, 0.14) 72%, rgba(14, 9, 24, 0) 100%)",
          filter: "blur(64px)",
        }}
      />

      {/* Secondary deep indigo-violet depth wash */}
      <motion.div
        animate={
          reduced
            ? undefined
            : {
                opacity: [0.4, 0.54, 0.4],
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
            "radial-gradient(60% 55% at 58% 50%, rgba(91, 70, 232, 0.24) 0%, rgba(255, 109, 90, 0.1) 55%, rgba(14, 9, 24, 0) 100%)",
          filter: "blur(72px)",
        }}
      />

      {/* Whole-page dotted graph + mouse-tracking spider canvas */}
      {!reduced && <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />}

      {/* Soft outer vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(92% 82% at 50% 45%, transparent 55%, rgba(14, 9, 24, 0.9) 100%)",
        }}
      />
    </div>
  );
}
