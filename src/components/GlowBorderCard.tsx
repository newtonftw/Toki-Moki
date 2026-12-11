import type { ReactNode } from "react";
import { motion } from "motion/react";

type GlowBorderCardProps = {
  children: ReactNode;
  gradient?: string;
  duration?: number;
  className?: string;
  innerClassName?: string;
};

/**
 * Signature portfolio card wrapper with a rotating conic-gradient 1.5px stroke.
 */
export default function GlowBorderCard({
  children,
  gradient = "conic-gradient(from 0deg, #5c32a6, #8b5cf6, #38bdf8, #f472b6, #5c32a6)",
  duration = 6,
  className = "",
  innerClassName = "bg-white",
}: GlowBorderCardProps) {
  return (
    <div
      className={`relative rounded-[23.5px] p-[1.5px] overflow-hidden shadow-[0_14px_30px_-14px_rgba(32,24,45,0.18)] ${className}`}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[60%] rounded-full"
        style={{ background: gradient }}
        animate={{ rotate: 360 }}
        transition={{ duration, ease: "linear", repeat: Infinity }}
      />
      <div className={`relative z-10 h-full rounded-[22px] ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}
