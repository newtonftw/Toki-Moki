import { useEffect, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";

type Pos = { x: number; y: number; x2: number; y2: number; x3: number; y3: number; h: number };

const clamp = (n: number) => Math.min(n, 100);

const PORTFOLIO_PALETTE = {
  hue: [262, 235, 305] as [number, number, number],
  navBase: "rgb(249 248 252 / 0.88)",
  navBorder: (h: number) => `hsla(${h}, 45%, 82%, 0.75)`,
  layers: (p: Pos) => [
    `radial-gradient(680px circle at ${p.x}% ${p.y}%, hsla(${p.h}, 78%, 76%, 0.36), hsla(${p.h}, 70%, 88%, 0.14) 45%, transparent 75%)`,
    `radial-gradient(560px circle at ${clamp(p.x2 + 18)}% ${clamp(p.y2 + 14)}%, hsla(335, 85%, 82%, 0.28), hsla(335, 80%, 90%, 0.10) 50%, transparent 75%)`,
    `radial-gradient(520px circle at ${100 - p.x3}% ${clamp(p.y3 + 22)}%, hsla(28, 95%, 80%, 0.24), hsla(28, 90%, 90%, 0.08) 50%, transparent 75%)`,
    `radial-gradient(600px circle at ${100 - p.x2}% ${100 - p.y3}%, hsla(172, 65%, 74%, 0.20), hsla(172, 60%, 88%, 0.06) 50%, transparent 75%)`,
  ],
};

/**
 * Interactive ambient background copied from the portfolio palette that shifts
 * radial violet/rose/peach/teal glows smoothly as the cursor moves.
 */
export default function InteractiveBackground() {
  const prefersReducedMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);

  const rawX = useMotionValue(50);
  const rawY = useMotionValue(35);
  const x = useSpring(rawX, { stiffness: 120, damping: 28, mass: 0.6 });
  const y = useSpring(rawY, { stiffness: 120, damping: 28, mass: 0.6 });

  const x2 = useSpring(rawX, { stiffness: 45, damping: 22, mass: 1 });
  const y2 = useSpring(rawY, { stiffness: 45, damping: 22, mass: 1 });
  const x3 = useSpring(rawX, { stiffness: 22, damping: 20, mass: 1.2 });
  const y3 = useSpring(rawY, { stiffness: 22, damping: 20, mass: 1.2 });

  const hue = useTransform(x, [0, 50, 100], PORTFOLIO_PALETTE.hue);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    setEnabled(mq.matches);
    const onMq = () => setEnabled(mq.matches);
    mq.addEventListener("change", onMq);
    return () => mq.removeEventListener("change", onMq);
  }, []);

  useEffect(() => {
    if (!enabled || prefersReducedMotion) return;
    const onMove = (e: MouseEvent) => {
      rawX.set((e.clientX / window.innerWidth) * 100);
      rawY.set((e.clientY / window.innerHeight) * 100);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [enabled, prefersReducedMotion, rawX, rawY]);

  useEffect(() => {
    if (!enabled || prefersReducedMotion) return;
    const root = document.documentElement;
    const write = () => {
      const h = hue.get();
      const glow = PORTFOLIO_PALETTE.layers({
        x: x.get(),
        y: y.get(),
        x2: x2.get(),
        y2: y2.get(),
        x3: x3.get(),
        y3: y3.get(),
        h,
      }).join(", ");
      root.style.setProperty("--bg-glow", glow);
      root.style.setProperty("--bg-hue", `${h}`);
      root.style.setProperty("--bg-nav-base", PORTFOLIO_PALETTE.navBase);
      root.style.setProperty("--bg-nav-border", PORTFOLIO_PALETTE.navBorder(h));
    };
    write();
    root.dataset.liveBg = "1";
    const unsubs = [x, y, x2, y2, x3, y3, hue].map((v) => v.on("change", write));
    return () => {
      unsubs.forEach((u) => u());
      delete root.dataset.liveBg;
      ["--bg-glow", "--bg-hue", "--bg-nav-base", "--bg-nav-border"].forEach((v) =>
        root.style.removeProperty(v),
      );
    };
  }, [enabled, prefersReducedMotion, x, y, x2, y2, x3, y3, hue]);

  if (!enabled || prefersReducedMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
      style={{ backgroundImage: "var(--bg-glow)" }}
    />
  );
}
