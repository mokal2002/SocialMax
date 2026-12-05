import { useEffect, useRef, useState } from "react";
import { useInView } from "../hooks/useInView";
import { useReducedMotion } from "../hooks/useReducedMotion";

interface CountUpProps {
  end: number;
  suffix?: string;
  durationMs?: number;
}

export function CountUp({ end, suffix = "", durationMs = 1100 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { threshold: 0.1 });
  const reduced = useReducedMotion();
  const [value, setValue] = useState(reduced ? end : 0);
  const startedRef = useRef(false);

  useEffect(() => {
    if (reduced) {
      setValue(end);
      return;
    }
    if (!inView || startedRef.current) return;
    startedRef.current = true;

    const start = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * end));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [end, durationMs, inView, reduced]);

  return (
    <span ref={ref}>
      {value.toLocaleString()}
      {suffix}
    </span>
  );
}
