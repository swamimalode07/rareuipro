"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type DialProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange"
> & {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  format?: (value: number) => string;
  disabled?: boolean;
};

const SWEEP = 270;
const TICKS = 41;
const WHEEL_PX = 40;
const turn = { type: "spring", stiffness: 520, damping: 30 } as const;

function Dial({
  value,
  defaultValue,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  label = "Value",
  format = (v) => String(v),
  disabled,
  className,
  ...props
}: DialProps) {
  const reduceMotion = useReducedMotion();
  const knobRef = React.useRef<HTMLDivElement>(null);
  const [internal, setInternal] = React.useState(defaultValue ?? min);
  const current = Math.min(max, Math.max(min, value ?? internal));
  const fraction = max > min ? (current - min) / (max - min) : 0;
  const angle = -SWEEP / 2 + fraction * SWEEP;

  // decimals in step, so 0.1 steps don't drift into 0.30000000000000004
  const decimals = (String(step).split(".")[1] ?? "").length;
  const snap = React.useCallback(
    (v: number) => {
      const stepped = Math.round((v - min) / step) * step + min;
      return Number(Math.min(max, Math.max(min, stepped)).toFixed(decimals));
    },
    [min, max, step, decimals],
  );

  const latest = React.useRef(current);
  React.useEffect(() => {
    latest.current = current;
  }, [current]);

  const commit = React.useCallback(
    (next: number) => {
      const snapped = snap(next);
      if (snapped === latest.current) return;
      latest.current = snapped;
      if (value === undefined) setInternal(snapped);
      onValueChange?.(snapped);
    },
    [snap, value, onValueChange],
  );

  const commitRef = React.useRef(commit);
  React.useEffect(() => {
    commitRef.current = commit;
  });

  // wheel needs a non-passive listener so the page doesn't scroll while turning
  React.useEffect(() => {
    const el = knobRef.current;
    if (!el || disabled) return;
    let travel = 0;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      travel -= event.deltaY;
      while (Math.abs(travel) >= WHEEL_PX) {
        commitRef.current(latest.current + Math.sign(travel) * step);
        travel -= Math.sign(travel) * WHEEL_PX;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [disabled, step]);

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0) return;
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    const box = target.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    let last = fraction;

    // the pointer's angle around the centre sets the value, so a click jumps there and a drag follows exactly
    const follow = (e: { clientX: number; clientY: number }) => {
      const degrees =
        (Math.atan2(e.clientX - cx, cy - e.clientY) * 180) / Math.PI;
      let next = (degrees + SWEEP / 2) / SWEEP;
      // the gap at the bottom sticks to whichever end the pointer came from
      if (next < 0 || next > 1) next = last > 0.5 ? 1 : 0;
      last = next;
      commitRef.current(min + next * (max - min));
    };
    follow(event);

    const up = () => {
      target.removeEventListener("pointermove", follow);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
    };
    target.addEventListener("pointermove", follow);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const big = Math.max(step, (max - min) / 10);
    const keys: Record<string, number> = {
      ArrowUp: current + step,
      ArrowRight: current + step,
      ArrowDown: current - step,
      ArrowLeft: current - step,
      PageUp: current + big,
      PageDown: current - big,
      Home: min,
      End: max,
    };
    if (event.key in keys) {
      event.preventDefault();
      commit(keys[event.key]);
    }
  }

  return (
    <div
      data-slot="dial"
      data-disabled={disabled ? "" : undefined}
      className={cn(
        "flex w-max flex-col items-center gap-3 data-[disabled]:opacity-50",
        className,
      )}
      {...props}
    >
      <div
        onPointerDown={handlePointerDown}
        className="relative size-40 cursor-pointer touch-none select-none"
      >
        <svg
          viewBox="0 0 160 160"
          aria-hidden="true"
          className="absolute inset-0 size-full"
        >
          {Array.from({ length: TICKS }, (_, i) => {
            const t = i / (TICKS - 1);
            const a = ((-SWEEP / 2 + t * SWEEP - 90) * Math.PI) / 180;
            const major = i % 5 === 0;
            const inner = major ? 66 : 69;
            const lit = t <= fraction + 1e-6 && fraction > 0;
            return (
              <line
                key={i}
                x1={80 + Math.cos(a) * inner}
                y1={80 + Math.sin(a) * inner}
                x2={80 + Math.cos(a) * 75}
                y2={80 + Math.sin(a) * 75}
                strokeWidth={major ? 2 : 1.4}
                strokeLinecap="round"
                className={cn(
                  "transition-colors duration-150",
                  lit
                    ? "stroke-[#FC4C01]"
                    : "stroke-neutral-300 dark:stroke-neutral-700",
                )}
              />
            );
          })}
        </svg>

        <div
          ref={knobRef}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={current}
          aria-valuetext={format(current)}
          aria-disabled={disabled || undefined}
          onKeyDown={handleKeyDown}
          className="absolute inset-[22%] rounded-full bg-[radial-gradient(circle_at_50%_28%,#FFFFFF,#ECECEE_62%,#E2E2E5)] shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_2px_2px_rgb(0_0_0/0.1),0_10px_18px_-6px_rgb(0_0_0/0.3),inset_0_1px_0_rgb(255_255_255/0.9),inset_0_-2px_3px_rgb(0_0_0/0.06)] outline-none select-none focus-visible:ring-2 focus-visible:ring-black/15 dark:bg-[radial-gradient(circle_at_50%_28%,#3A3A3D,#29292B_62%,#222224)] dark:shadow-[0_0_0_1px_rgb(0_0_0/0.7),0_2px_2px_rgb(0_0_0/0.5),0_12px_20px_-6px_rgb(0_0_0/0.8),inset_0_1px_0_rgb(255_255_255/0.1),inset_0_-2px_3px_rgb(0_0_0/0.3)] dark:focus-visible:ring-white/20"
        >
          <motion.div
            className="absolute inset-0"
            initial={false}
            animate={{ rotate: angle }}
            transition={reduceMotion ? { duration: 0 } : turn}
          >
            <span className="absolute top-[9%] left-1/2 h-[18%] w-[3px] -translate-x-1/2 rounded-full bg-neutral-800 dark:bg-neutral-100" />
          </motion.div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-0.5">
        <output className="text-lg font-semibold text-neutral-900 tabular-nums dark:text-neutral-50">
          {format(current)}
        </output>
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          {label}
        </span>
      </div>
    </div>
  );
}

export { Dial, type DialProps };
export default Dial;
