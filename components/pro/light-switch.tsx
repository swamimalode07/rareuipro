"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type LightSwitchProps = Omit<
  React.ComponentProps<"button">,
  "onChange" | "value"
> & {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  glow?: boolean;
};

const rock = { type: "spring", stiffness: 600, damping: 24 } as const;

function LightSwitch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  glow = false,
  disabled,
  onClick,
  className,
  "aria-label": ariaLabel = "Light",
  ...props
}: LightSwitchProps) {
  const reduceMotion = useReducedMotion();
  const [internal, setInternal] = React.useState(defaultChecked);
  const on = checked ?? internal;

  function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (checked === undefined) setInternal(!on);
    onCheckedChange?.(!on);
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      disabled={disabled}
      data-slot="light-switch"
      data-state={on ? "on" : "off"}
      onClick={handleClick}
      className={cn(
        "relative flex size-28 cursor-pointer items-center justify-center rounded-[26px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_2px_rgb(0_0_0/0.06),0_8px_18px_-8px_rgb(0_0_0/0.16)] outline-none transition-shadow duration-500 [perspective:420px] focus-visible:ring-2 focus-visible:ring-black/15 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#1E1E20] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_0_0_1px_rgb(0_0_0/0.6),0_1px_2px_rgb(0_0_0/0.5),0_10px_22px_-10px_rgb(0_0_0/0.7)] dark:focus-visible:ring-white/20",
        glow &&
          on &&
          "shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_2px_rgb(0_0_0/0.06),0_8px_18px_-8px_rgb(0_0_0/0.16),0_0_48px_6px_rgb(255_190_120/0.35)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_0_0_1px_rgb(0_0_0/0.6),0_1px_2px_rgb(0_0_0/0.5),0_0_56px_8px_rgb(255_170_90/0.22)]",
        className,
      )}
      {...props}
    >
      {/* the recess the rocker sits in */}
      <span
        aria-hidden="true"
        className="absolute h-[62%] w-[42%] rounded-[14px] bg-neutral-100 shadow-[inset_0_1px_3px_rgb(0_0_0/0.16)] dark:bg-[#121213] dark:shadow-[inset_0_1px_3px_rgb(0_0_0/0.7)]"
      />
      <motion.span
        aria-hidden="true"
        className={cn(
          "relative h-[56%] w-[36%] overflow-hidden rounded-[11px] bg-[#FBFBFA] transition-shadow duration-200 dark:bg-[#2C2C2F]",
          // on lifts the top end, which keeps the shadow tight; off lifts the bottom end, which throws it longer
          on
            ? "shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_1px_rgb(0_0_0/0.08)] dark:shadow-[0_0_0_1px_rgb(0_0_0/0.5),0_1px_1px_rgb(0_0_0/0.4)]"
            : "shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_3px_4px_rgb(0_0_0/0.14)] dark:shadow-[0_0_0_1px_rgb(0_0_0/0.5),0_3px_4px_rgb(0_0_0/0.55)]",
        )}
        initial={false}
        animate={{ rotateX: on ? -10 : 10 }}
        transition={reduceMotion ? { duration: 0 } : rock}
      >
        {/* the pressed half faces away from the light and goes darker */}
        <motion.span
          className="absolute inset-0 bg-gradient-to-b from-black/[0.09] via-transparent to-white/40 dark:from-black/40 dark:to-white/[0.07]"
          initial={false}
          animate={{ opacity: on ? 0 : 1 }}
          transition={{ duration: 0.2 }}
        />
        <motion.span
          className="absolute inset-0 bg-gradient-to-b from-white/40 via-transparent to-black/[0.09] dark:from-white/[0.07] dark:to-black/40"
          initial={false}
          animate={{ opacity: on ? 1 : 0 }}
          transition={{ duration: 0.2 }}
        />
        <span className="absolute inset-x-[30%] top-[16%] h-[3px] rounded-full bg-black/10 dark:bg-white/10" />
      </motion.span>
      <span
        aria-hidden="true"
        className={cn(
          "absolute bottom-[9%] size-1.5 rounded-full transition-[background-color,box-shadow] duration-300",
          on
            ? "bg-[#FC4C01] shadow-[0_0_6px_rgb(252_76_1/0.7)]"
            : "bg-neutral-300 dark:bg-neutral-700",
        )}
      />
    </button>
  );
}

export { LightSwitch, type LightSwitchProps };
export default LightSwitch;
