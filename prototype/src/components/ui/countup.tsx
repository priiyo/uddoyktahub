"use client";
import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";

export function CountUp({ value, format, duration = 1.1 }: { value: number; format: (n: number) => string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? value : 0);
  const prev = useRef(0);
  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setV(value);
      return;
    }
    const c = animate(prev.current, value, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: (x) => setV(x) });
    prev.current = value;
    return () => c.stop();
  }, [inView, value, duration, reduce]);
  return <span ref={ref} className="tabular">{format(Math.round(v * 10) / 10)}</span>;
}
