"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type SignaturePadProps = Omit<React.ComponentProps<"div">, "onChange"> & {
  penWidth?: number;
  onSignatureChange?: (dataUrl: string | null) => void;
  placeholder?: string;
};

type Point = { x: number; y: number; w: number };
type Stroke = { color: string; points: Point[] };

const mid = (a: Point, b: Point) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});

// draws the newest piece of a stroke as a curve through the midpoints, which keeps it smooth
function drawSegment(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  i: number,
) {
  const p = points[i];
  if (i === 0) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.w / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const prev = points[i - 1];
  const before = points[i - 2] ?? prev;
  const from = mid(before, prev);
  const to = mid(prev, p);
  ctx.lineWidth = (prev.w + p.w) / 2;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(prev.x, prev.y, to.x, to.y);
  ctx.stroke();
}

function ToolButton({
  disabled,
  onClick,
  children,
}: {
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="h-7 cursor-pointer rounded-full px-3 text-[13px] font-medium text-neutral-600 transition-colors outline-none hover:bg-black/[0.05] hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-black/15 disabled:cursor-default disabled:text-neutral-300 disabled:hover:bg-transparent dark:text-neutral-300 dark:hover:bg-white/[0.07] dark:hover:text-white dark:focus-visible:ring-white/20 dark:disabled:text-neutral-700"
    >
      {children}
    </button>
  );
}

function SignaturePad({
  penWidth = 2.6,
  onSignatureChange,
  placeholder = "Sign here",
  className,
  ...props
}: SignaturePadProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const strokes = React.useRef<Stroke[]>([]);
  const [count, setCount] = React.useState(0);
  const changeCallback = React.useRef(onSignatureChange);
  const hasInk = count > 0;

  React.useEffect(() => {
    changeCallback.current = onSignatureChange;
  });

  const context = React.useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return null;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    return ctx;
  }, []);

  const redraw = React.useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = context();
    if (!canvas || !ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const dpr = canvas.width / Math.max(canvas.clientWidth, 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const stroke of strokes.current) {
      ctx.strokeStyle = ctx.fillStyle = stroke.color;
      stroke.points.forEach((_, i) => drawSegment(ctx, stroke.points, i));
    }
  }, [context]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      redraw();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [redraw]);

  const emit = React.useCallback(() => {
    setCount(strokes.current.length);
    const canvas = canvasRef.current;
    changeCallback.current?.(
      strokes.current.length && canvas ? canvas.toDataURL("image/png") : null,
    );
  }, []);

  function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return;
    const canvas = event.currentTarget;
    const ctx = context();
    if (!ctx) return;
    canvas.setPointerCapture(event.pointerId);

    const box = canvas.getBoundingClientRect();
    const color = getComputedStyle(canvas).color;
    const stroke: Stroke = { color, points: [] };
    strokes.current.push(stroke);
    // hide the hint on first touch, not when the stroke ends
    setCount(strokes.current.length);
    ctx.strokeStyle = ctx.fillStyle = color;

    const usesPressure = event.pointerType === "pen";
    let last = { x: 0, y: 0, t: 0 };
    let speed = 0;
    let width = penWidth;

    const add = (e: PointerEvent | React.PointerEvent) => {
      const x = e.clientX - box.left;
      const y = e.clientY - box.top;
      const t = e.timeStamp;
      if (stroke.points.length) {
        const dt = Math.max(t - last.t, 1);
        speed = speed * 0.7 + (Math.hypot(x - last.x, y - last.y) / dt) * 0.3;
      }
      // pens use real pressure; mice and fingers get thinner the faster they move
      const target = usesPressure
        ? penWidth * (0.4 + e.pressure * 1.2)
        : Math.min(
            penWidth * 1.5,
            Math.max(penWidth * 0.45, penWidth * 1.5 - speed * penWidth * 0.9),
          );
      width = stroke.points.length ? width * 0.6 + target * 0.4 : target;
      stroke.points.push({ x, y, w: width });
      last = { x, y, t };
      drawSegment(ctx, stroke.points, stroke.points.length - 1);
    };

    add(event);

    const move = (e: PointerEvent) => {
      const events = e.getCoalescedEvents?.() ?? [e];
      for (const ce of events.length ? events : [e]) add(ce);
    };
    const up = () => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      emit();
    };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
  }

  function undo() {
    strokes.current.pop();
    redraw();
    emit();
  }

  function clear() {
    strokes.current = [];
    redraw();
    emit();
  }

  return (
    <div
      data-slot="signature-pad"
      data-state={hasInk ? "signed" : "empty"}
      className={cn("flex w-[420px] max-w-full flex-col gap-1.5", className)}
      {...props}
    >
      <div className="relative h-48 overflow-hidden rounded-[22px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_2px_rgb(0_0_0/0.05),0_2px_6px_-2px_rgb(0_0_0/0.06)] dark:bg-[#1E1E20] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_0_0_1px_rgb(0_0_0/0.6),0_1px_2px_rgb(0_0_0/0.5)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 bottom-[28%] flex justify-center border-b border-neutral-200 pb-2 dark:border-white/10"
        >
          <span
            className={cn(
              "text-[15px] text-neutral-400 transition-opacity duration-200 select-none dark:text-neutral-500",
              hasInk && "opacity-0",
            )}
          >
            {placeholder}
          </span>
        </div>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={hasInk ? "Signature" : "Signature pad, empty"}
          onPointerDown={handlePointerDown}
          className="absolute inset-0 size-full cursor-crosshair touch-none text-neutral-900 dark:text-neutral-50"
        />
      </div>

      {/* controls sit outside the paper so ink can never run under them */}
      <div className="flex justify-end gap-1">
        <ToolButton disabled={!hasInk} onClick={undo}>
          Undo
        </ToolButton>
        <ToolButton disabled={!hasInk} onClick={clear}>
          Clear
        </ToolButton>
      </div>
    </div>
  );
}

export { SignaturePad, type SignaturePadProps };
export default SignaturePad;
