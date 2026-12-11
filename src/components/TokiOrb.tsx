import { motion } from "motion/react";

type TokiOrbProps = {
  size?: "sm" | "md" | "lg";
  active?: boolean;
  className?: string;
};

const SIZES = {
  sm: { box: "h-9 w-9", eyeW: "w-1", eyeH: "h-2", gap: "gap-2", mouthW: "w-2" },
  md: { box: "h-11 w-11", eyeW: "w-1", eyeH: "h-2", gap: "gap-2", mouthW: "w-2" },
  lg: { box: "h-14 w-14", eyeW: "w-1.5", eyeH: "h-2.5", gap: "gap-2.5", mouthW: "w-2.5" },
} as const;

/**
 * Toki Moki 3D Glass AI Orb — adapted directly from the portfolio's AskAboutWork orb.
 */
export default function TokiOrb({ size = "md", active = false, className = "" }: TokiOrbProps) {
  const s = SIZES[size];

  return (
    <div
      aria-hidden="true"
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/50 ${s.box} ${className}`}
      style={{
        background: "radial-gradient(circle at 35% 30%, #c084fc 0%, #6d28d9 45%, #1e1b4b 100%)",
        boxShadow:
          "0 8px 22px rgba(124, 58, 237, 0.36), 0 0 14px rgba(56, 189, 248, 0.25)",
      }}
    >
      <div className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,transparent_15%,rgba(3,4,12,0.75)_78%,#020208_100%)]" />
      <motion.div
        className="pointer-events-none absolute -inset-3 rounded-full opacity-65 blur-[6px]"
        style={{
          background: "conic-gradient(from 0deg, #f472b6, #818cf8, #38bdf8, #c084fc, #f472b6)",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 10, ease: "linear", repeat: Infinity }}
      />
      <motion.div
        className="pointer-events-none absolute -inset-2 rounded-full opacity-55 blur-[4px] mix-blend-screen"
        style={{
          background: "conic-gradient(from 180deg, #22d3ee, #a855f7, #ec4899, #6366f1, #22d3ee)",
        }}
        animate={{ rotate: -360 }}
        transition={{ duration: 7, ease: "linear", repeat: Infinity }}
      />
      <div className="pointer-events-none absolute inset-0 rounded-full border border-white/50 shadow-[inset_0_0_10px_rgba(255,255,255,0.5),inset_0_-8px_14px_rgba(0,0,0,0.65)]" />
      <div className="pointer-events-none absolute left-1.5 top-1 h-2 w-4 -rotate-25 rounded-full bg-white/55 blur-[1px]" />

      <div className="relative z-10 flex flex-col items-center justify-center gap-1.5">
        <motion.div
          className={`flex items-center ${s.gap}`}
          animate={{ x: [0, 1.5, -1.5, 0] }}
          transition={{ duration: 4.5, ease: "easeInOut", repeat: Infinity }}
        >
          <motion.span
            className={`${s.eyeH} ${s.eyeW} rounded-full bg-white shadow-[0_0_6px_#fff]`}
            animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
            transition={{ duration: 3.6, times: [0, 0.46, 0.5, 0.54, 1], repeat: Infinity }}
          />
          <motion.span
            className={`${s.eyeH} ${s.eyeW} rounded-full bg-white shadow-[0_0_6px_#fff]`}
            animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
            transition={{ duration: 3.6, times: [0, 0.46, 0.5, 0.54, 1], repeat: Infinity }}
          />
        </motion.div>
        <motion.span
          className={`${s.mouthW} rounded-full bg-white/90 shadow-[0_0_5px_#fff]`}
          animate={active ? { height: [2, 5, 2, 5.5, 2] } : { height: 2 }}
          transition={
            active
              ? { duration: 0.45, repeat: Infinity, ease: "easeInOut" }
              : { duration: 0.2 }
          }
        />
      </div>
    </div>
  );
}
