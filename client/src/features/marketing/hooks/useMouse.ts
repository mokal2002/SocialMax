import { useEffect, useState } from "react";

export interface MousePosition {
  x: number;
  y: number;
  normalizedX: number;
  normalizedY: number;
  active: boolean;
}

export function useMouse(disabled = false): MousePosition {
  const [pos, setPos] = useState<MousePosition>({
    x: 0,
    y: 0,
    normalizedX: 0,
    normalizedY: 0,
    active: false,
  });

  useEffect(() => {
    if (disabled || typeof window === "undefined") return;
    const isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    if (isTouch) return;

    const onMove = (e: MouseEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      setPos({
        x: e.clientX,
        y: e.clientY,
        normalizedX: (e.clientX / w - 0.5) * 2,
        normalizedY: (e.clientY / h - 0.5) * 2,
        active: true,
      });
    };

    const onLeave = () => {
      setPos((prev) => ({ ...prev, active: false }));
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
    };
  }, [disabled]);

  return pos;
}
