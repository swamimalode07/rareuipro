"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import AiStatus from "@/components/ui/ai-status";
import AttachmentTray from "@/components/ui/attachment-tray";
import VoiceOrb, {
  useMicLevel,
  type VoiceOrbState,
} from "@/components/ui/voice-orb";
import { cn } from "@/lib/utils";

// one small set drawn on a 16px grid with 1.5px strokes, so every icon has the same weight
const ICONS = {
  sidebar:
    "M4.5 2.75h7a2.5 2.5 0 0 1 2.5 2.5v5.5a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 2 10.75v-5.5a2.5 2.5 0 0 1 2.5-2.5ZM6.25 2.75v10.5",
  // the left pane of the sidebar icon, filled while the sidebar is open
  sidebarPane:
    "M4.5 2.75h1.75v10.5H4.5A2.5 2.5 0 0 1 2 10.75v-5.5a2.5 2.5 0 0 1 2.5-2.5Z",
  compose:
    "M7.25 2.75H5A2.25 2.25 0 0 0 2.75 5v6A2.25 2.25 0 0 0 5 13.25h6A2.25 2.25 0 0 0 13.25 11V8.75M11.6 2.4a1.25 1.25 0 0 1 1.77 1.77L8.3 9.25l-1.8.5.5-1.8 4.6-5.55Z",
  search: "M7.25 12.25a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM13.75 13.75l-3-3",
  voice: "M2.75 7v2M5.25 5v6M7.75 2.75v10.5M10.25 5v6M12.75 7v2",
  up: "M8 13V3.5M4 7.25l4-4 4 4",
  down: "M8 3v9.5M4 8.75l4 4 4-4",
  copy: "M5.75 5.75v-1.5a1.5 1.5 0 0 1 1.5-1.5h4.5a1.5 1.5 0 0 1 1.5 1.5v4.5a1.5 1.5 0 0 1-1.5 1.5h-1.5M4.25 5.75h4.5a1.5 1.5 0 0 1 1.5 1.5v4.5a1.5 1.5 0 0 1-1.5 1.5h-4.5a1.5 1.5 0 0 1-1.5-1.5v-4.5a1.5 1.5 0 0 1 1.5-1.5Z",
  check: "M3.25 8.5l3.25 3 6.25-7",
  retry: "M12.9 9.5a5 5 0 1 1-1.2-5.2M12.25 2.5v2.75H9.5",
  thumb:
    "M5.25 7v6.25M5.25 7l2.3-4.1a1.2 1.2 0 0 1 2.2.85L9.4 6.25h2.85a1.5 1.5 0 0 1 1.47 1.8l-.9 4.2a1.5 1.5 0 0 1-1.47 1.2H5.25M5.25 7H3.5a.75.75 0 0 0-.75.75v4.75c0 .41.34.75.75.75h1.75",
  trash:
    "M2.75 4.25h10.5M6.25 4.25V3a.75.75 0 0 1 .75-.75h2a.75.75 0 0 1 .75.75v1.25M4 4.25l.6 8.1a1.5 1.5 0 0 0 1.5 1.4h3.8a1.5 1.5 0 0 0 1.5-1.4l.6-8.1",
  chevronDown: "M4.5 6.25 8 9.75l3.5-3.5",
  chevronRight: "M6.25 4.5 9.75 8l-3.5 3.5",
  map: "M6 3.25 2.75 4.5v8.25L6 11.5l4 1.25 3.25-1.25V3.25L10 4.5 6 3.25ZM6 3.25v8.25M10 4.5v8.25",
  code: "M5.5 5 2.5 8l3 3M10.5 5l3 3-3 3",
  pen: "M10.6 3.4a1.5 1.5 0 0 1 2.1 2.1L6 12.2l-2.75.55.55-2.75 6.8-6.6Z",
};

function Icon({
  name,
  flip,
  filled,
  className,
}: {
  name: keyof typeof ICONS;
  flip?: boolean;
  filled?: keyof typeof ICONS;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={cn("size-4 shrink-0", flip && "rotate-180", className)}
    >
      {filled && <path d={ICONS[filled]} fill="currentColor" />}
      <path
        d={ICONS[name]}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  files?: string[];
  thinking?: string[];
  thoughtFor?: number;
  feedback?: "up" | "down";
};

type Conversation = {
  id: string;
  title: string;
  updatedAt: number;
  messages: Message[];
};

type Model = { id: string; name: string; description?: string };

type Suggestion = {
  title: string;
  description: string;
  prompt: string;
  icon?: React.ReactNode;
};

type User = { name: string; detail?: string; avatar?: string };

// a reply streams text, and may stream reasoning steps first
type Chunk = string | { thinking: string };

type RespondInput = {
  prompt: string;
  files: File[];
  model: string;
  history: Message[];
  signal: AbortSignal;
};

type Respond = (input: RespondInput) => AsyncIterable<Chunk>;

type AiChatProps = Omit<React.ComponentProps<"div">, "children"> & {
  name?: string;
  logo?: React.ReactNode;
  user?: User;
  greeting?: [string, string];
  suggestions?: Suggestion[];
  models?: Model[];
  initialConversations?: Conversation[];
  respond?: Respond;
};

const DAY = 24 * 60 * 60 * 1000;

const DEFAULT_SUGGESTIONS: Suggestion[] = [
  {
    title: "Plan a trip",
    description: "Three calm days in Kyoto",
    prompt: "Plan a three day trip to Kyoto",
    icon: <Icon name="map" />,
  },
  {
    title: "Write code",
    description: "A React hook that debounces",
    prompt: "Write a React hook that debounces a value",
    icon: <Icon name="code" />,
  },
  {
    title: "Draft a note",
    description: "A short thank you message",
    prompt: "Write a short note to say thanks to my team",
    icon: <Icon name="pen" />,
  },
];

const DEFAULT_MODELS: Model[] = [
  { id: "fast", name: "Rare Fast", description: "Quick everyday answers" },
  {
    id: "pro",
    name: "Rare Pro",
    description: "Thinks longer on hard problems",
  },
];

const DEFAULT_USER: User = { name: "Alex Rivera", detail: "Pro" };

// a fixed clock keeps the seeded history identical on server and client
const SEED_NOW = Date.UTC(2026, 10, 28, 12);

const DEMO_CONVERSATIONS: Conversation[] = [
  {
    id: "kyoto",
    title: "Three days in Kyoto",
    updatedAt: SEED_NOW - 2 * 60 * 60 * 1000,
    messages: [
      { id: "kyoto-1", role: "user", text: "Plan a three day trip to Kyoto" },
      {
        id: "kyoto-2",
        role: "assistant",
        thinking: [
          "Grouping sights by area so each day has less travel",
          "Putting the busiest places early in the morning",
          "Leaving the last evening light before the train",
        ],
        thoughtFor: 3,
        text: "Here's a calm three day plan:\n\n1. **Day one:** Fushimi Inari before the crowds, then an evening walk through Gion.\n2. **Day two:** Arashiyama bamboo grove and a slow lunch by the river.\n3. **Day three:** Kiyomizu-dera, then Nishiki Market for an early dinner.\n\nWant me to add places to stay near each area?",
      },
    ],
  },
  {
    id: "debounce",
    title: "Debounce hook in React",
    updatedAt: SEED_NOW - 5 * 60 * 60 * 1000,
    messages: [
      {
        id: "debounce-1",
        role: "user",
        text: "Write a React hook that debounces a value",
      },
      {
        id: "debounce-2",
        role: "assistant",
        thinking: [
          "A timeout that resets whenever the value changes",
          "Cleaning up the timer so it never fires after unmount",
        ],
        thoughtFor: 2,
        text: "This keeps the latest value and only updates after it stops changing:\n\n```tsx\nfunction useDebounced<T>(value: T, delay = 300) {\n  const [debounced, setDebounced] = useState(value);\n  useEffect(() => {\n    const timer = setTimeout(() => setDebounced(value), delay);\n    return () => clearTimeout(timer);\n  }, [value, delay]);\n  return debounced;\n}\n```\n\nUse it for search inputs so you only fetch once the user pauses typing.",
      },
    ],
  },
  {
    id: "sourdough",
    title: "Sourdough starter basics",
    updatedAt: SEED_NOW - 3 * DAY,
    messages: [
      {
        id: "sourdough-1",
        role: "user",
        text: "How does a sourdough starter work?",
      },
      {
        id: "sourdough-2",
        role: "assistant",
        text: "A starter is flour and water that wild yeast and bacteria have moved into. The **yeast** makes gas that raises the bread, and the **bacteria** add the sour taste. Feed it on a schedule and it stays strong.",
      },
    ],
  },
];

const enter = { type: "spring", stiffness: 300, damping: 22 } as const;
const slide = { type: "spring", stiffness: 300, damping: 30 } as const;
const pop = { type: "spring", stiffness: 500, damping: 30 } as const;

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

const clock = () => performance.now();

// stands in for a model; replace it with your own API that streams reasoning and text
async function* demoRespond({
  prompt,
  files,
  model,
  signal,
}: RespondInput): AsyncIterable<Chunk> {
  const topic = prompt.trim().replace(/[.?!]+$/, "");
  const wantsCode = /\b(code|hook|function|react|component|script)\b/i.test(
    topic,
  );
  const steps = [
    `Reading the question: "${topic}"`,
    files.length
      ? `Looking through ${files.length === 1 ? files[0].name : `${files.length} files`}`
      : "Working out what a useful answer looks like",
    wantsCode
      ? "Sketching the smallest code that works"
      : "Ordering the steps from simple to detailed",
    ...(model === "pro" ? ["Checking the answer for gaps"] : []),
  ];
  for (const step of steps) {
    await wait(700, signal);
    yield { thinking: step };
  }

  const answer = wantsCode
    ? `Here's a small, typed version you can drop in:\n\n\`\`\`tsx\nfunction useToggle(initial = false) {\n  const [on, setOn] = useState(initial);\n  const toggle = useCallback(() => setOn((v) => !v), []);\n  return [on, toggle] as const;\n}\n\`\`\`\n\nSwap the body for your own logic; the shape stays the same. Want tests for it too?`
    : `Here's a simple way to approach **${topic.toLowerCase()}**:\n\n1. **Start small.** Pick the one part that matters most and do that first.\n2. **Make it real.** Get a rough version working before you polish it.\n3. **Look again.** See what you have and decide what to improve next.\n\nTell me more and I can turn this into a step by step plan.`;

  await wait(250, signal);
  for (const word of answer.split(/(?<=\s)/)) {
    await wait(22 + Math.random() * 34, signal);
    yield word;
  }
}

// a speech-like loudness that drives the orb in voice mode
function useSpeechLevel(active: boolean) {
  const [level, setLevel] = React.useState(0);
  React.useEffect(() => {
    if (!active) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const syllables = Math.abs(Math.sin(t * 7.3) * Math.sin(t * 2.1 + 1));
      setLevel(0.15 + syllables * 0.8 * (Math.sin(t * 1.3) > -0.6 ? 1 : 0.1));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active]);
  return active ? level : 0;
}

function titleFrom(prompt: string) {
  const clean = prompt.trim().replace(/\s+/g, " ");
  return clean.length > 40 ? `${clean.slice(0, 40).trimEnd()}…` : clean;
}

// fades the top or bottom edge of a scroller only while there is more content past it
function useEdgeFade(size = 28) {
  const [edges, setEdges] = React.useState({ top: false, bottom: false });
  const cleanup = React.useRef<(() => void) | undefined>(undefined);

  const attach = React.useCallback((el: HTMLElement | null) => {
    cleanup.current?.();
    cleanup.current = undefined;
    if (!el) return;
    const update = () => {
      const top = el.scrollTop > 1;
      const bottom = el.scrollHeight - el.scrollTop - el.clientHeight > 1;
      setEdges((prev) =>
        prev.top === top && prev.bottom === bottom ? prev : { top, bottom },
      );
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    el.addEventListener("scroll", update, { passive: true });
    update();
    cleanup.current = () => {
      observer.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);

  const style: React.CSSProperties = {
    maskImage: `linear-gradient(to bottom, ${edges.top ? "transparent" : "black"}, black ${size}px, black calc(100% - ${size}px), ${edges.bottom ? "transparent" : "black"})`,
  };
  return [attach, style] as const;
}

// the Rare UI flower, the default mark beside the assistant's name
function Flower({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 263 252"
      aria-hidden="true"
      className={cn("size-[18px] shrink-0 text-[#FC4C01]", className)}
    >
      {[
        "M155.726 142.646C146.149 139.871 142.461 128.258 148.681 120.466L187.804 71.4521C197.894 58.8118 216.188 56.4448 229.162 66.1009L255.614 85.7874C261.744 90.3494 264.325 98.2844 262.053 105.58L251.408 139.759C246.55 155.357 230.105 164.2 214.415 159.653L155.726 142.646Z",
        "M143.404 115.886C137.806 124.137 125.622 124.056 120.132 115.732L85.6075 63.3779C76.7038 49.876 80.1057 31.7465 93.2985 22.3909L120.196 3.31712C126.428 -1.1029 134.773 -1.10601 141.009 3.30938L170.226 23.9958C183.559 33.4357 186.888 51.808 177.715 65.3256L143.404 115.886Z",
        "M115.051 118.12C121.167 125.995 117.326 137.557 107.713 140.206L47.2524 156.862C31.6599 161.158 15.4689 152.32 10.648 136.882L0.819439 105.408C-1.45817 98.1138 1.11742 90.1769 7.2438 85.6103L35.9463 64.2156C49.0442 54.4526 67.546 56.964 77.5674 69.8653L115.051 118.12Z",
        "M109.654 146.532C119.096 143.328 128.766 150.741 128.123 160.691L124.084 223.274C123.043 239.413 109.394 251.822 93.2286 251.327L60.2704 250.318C52.6329 250.085 45.9754 245.054 43.6643 237.771L32.8367 203.649C27.8957 188.078 36.3217 171.416 51.7915 166.166L109.654 146.532Z",
        "M133.079 159.806C132.95 149.836 142.988 142.93 152.253 146.616L210.525 169.796C225.553 175.774 233.137 192.589 227.67 207.811L216.526 238.844C213.944 246.035 207.102 250.813 199.461 250.76L163.663 250.513C147.327 250.401 134.085 237.238 133.872 220.903L133.079 159.806Z",
      ].map((d) => (
        <path key={d} d={d} fill="currentColor" />
      ))}
    </svg>
  );
}

const press =
  "transition-[background-color,border-color,color,transform,opacity] duration-150 ease-out active:scale-95 motion-reduce:transition-none";

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-black/15 dark:focus-visible:ring-white/20";

function IconButton({
  label,
  size = "md",
  className,
  ...props
}: React.ComponentProps<"button"> & { label: string; size?: "sm" | "md" }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "flex shrink-0 cursor-pointer items-center justify-center text-neutral-500 hover:bg-black/[0.05] hover:text-neutral-900 disabled:pointer-events-none disabled:opacity-40 dark:text-neutral-400 dark:hover:bg-white/[0.07] dark:hover:text-white",
        size === "md" ? "size-8 rounded-[10px]" : "size-7 rounded-lg",
        press,
        focusRing,
        className,
      )}
      {...props}
    />
  );
}

function Swap({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={id}
        initial={{ opacity: 0, scale: 0.6, filter: "blur(2px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        exit={{ opacity: 0, scale: 0.6, filter: "blur(2px)" }}
        transition={pop}
        className="flex"
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <IconButton
      size="sm"
      label={copied ? "Copied" : label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        } catch {
          // clipboard access can be refused; the button simply stays as is
        }
      }}
    >
      <Swap id={copied ? "check" : "copy"}>
        {copied ? <Icon name="check" /> : <Icon name="copy" />}
      </Swap>
    </IconButton>
  );
}

// new words arrive from a soft blur, so a streaming reply reads as written rather than dumped
function Words({ text, live }: { text: string; live: boolean }) {
  const reduceMotion = useReducedMotion();
  if (!live || reduceMotion) return <>{text}</>;
  return (
    <>
      {text.split(/(\s+)/).map((part, i) =>
        /^\s+$/.test(part) || !part ? (
          part
        ) : (
          <motion.span
            key={i}
            initial={{ opacity: 0, filter: "blur(4px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            {part}
          </motion.span>
        ),
      )}
    </>
  );
}

function Inline({ text, live }: { text: string; live: boolean }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          return (
            <strong
              key={i}
              className="font-semibold text-neutral-900 dark:text-white"
            >
              <Words text={part.slice(2, -2)} live={live} />
            </strong>
          );
        }
        if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
          return (
            <code
              key={i}
              className="rounded-md bg-black/[0.05] px-1.5 py-0.5 font-mono text-[0.85em] dark:bg-white/[0.08]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <Words key={i} text={part} live={live} />;
      })}
    </>
  );
}

type Block =
  | { kind: "p"; text: string }
  | { kind: "h"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: string[] }
  | { kind: "code"; lang: string; code: string };

// a small, safe markdown reader: paragraphs, headings, lists, bold, inline code and fenced code
function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^```(\w*)/);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```"))
        code.push(lines[i++]);
      i++;
      blocks.push({
        kind: "code",
        lang: fence[1] || "text",
        code: code.join("\n"),
      });
      continue;
    }
    if (/^#{1,3}\s/.test(line)) {
      blocks.push({ kind: "h", text: line.replace(/^#{1,3}\s/, "") });
      i++;
      continue;
    }
    const ordered = /^\d+\.\s/.test(line);
    if (ordered || /^[-*]\s/.test(line)) {
      const marker = ordered ? /^\d+\.\s/ : /^[-*]\s/;
      const items: string[] = [];
      while (i < lines.length && marker.test(lines[i])) {
        items.push(lines[i++].replace(marker, ""));
      }
      blocks.push({ kind: ordered ? "ol" : "ul", items });
      continue;
    }
    if (!line.trim()) {
      i++;
      continue;
    }
    const paragraph: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(```|#{1,3}\s|\d+\.\s|[-*]\s)/.test(lines[i])
    ) {
      paragraph.push(lines[i++]);
    }
    blocks.push({ kind: "p", text: paragraph.join(" ") });
  }
  return blocks;
}

function Markdown({ text, live }: { text: string; live: boolean }) {
  return (
    <div className="flex flex-col gap-3 text-[14.5px] leading-[1.7] text-neutral-700 dark:text-neutral-300">
      {parseMarkdown(text).map((block, i) => {
        if (block.kind === "code") {
          return (
            <div
              key={i}
              className="overflow-hidden rounded-xl bg-black/[0.03] dark:bg-black/30"
            >
              <div className="flex h-9 items-center justify-between pr-1 pl-3.5">
                <span className="font-mono text-xs text-neutral-500">
                  {block.lang}
                </span>
                <CopyButton text={block.code} label="Copy code" />
              </div>
              <pre className="overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-neutral-800 dark:text-neutral-200">
                <code>{block.code}</code>
              </pre>
            </div>
          );
        }
        if (block.kind === "h") {
          return (
            <h4
              key={i}
              className="pt-1 font-runde text-base font-semibold text-neutral-900 dark:text-white"
            >
              <Inline text={block.text} live={live} />
            </h4>
          );
        }
        if (block.kind === "ul" || block.kind === "ol") {
          const List = block.kind;
          return (
            <List
              key={i}
              className={cn(
                "flex flex-col gap-1.5 pl-5 marker:text-neutral-400 dark:marker:text-neutral-500",
                block.kind === "ol" ? "list-decimal" : "list-disc",
              )}
            >
              {block.items.map((item, j) => (
                <li key={j} className="pl-1">
                  <Inline text={item} live={live} />
                </li>
              ))}
            </List>
          );
        }
        return (
          <p key={i}>
            <Inline text={block.text} live={live} />
          </p>
        );
      })}
    </div>
  );
}

type Phase = "thinking" | "writing" | "done";

// one status per reply: thinking with its latest step, writing while text streams, then how long it took
function ReplyStatus({
  phase,
  steps,
  seconds,
}: {
  phase: Phase;
  steps: string[];
  seconds?: number;
}) {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const canOpen = phase === "done" && steps.length > 0;

  return (
    <div className="flex flex-col">
      <div
        className={cn(
          "relative -ml-1.5 flex w-fit items-center gap-1 rounded-lg pr-1.5 pl-1",
          canOpen &&
            "transition-colors duration-150 hover:bg-black/[0.04] dark:hover:bg-white/[0.05]",
        )}
      >
        <AiStatus
          state={phase}
          detail={phase === "thinking" ? steps[steps.length - 1] : undefined}
          elapsed={phase === "done" ? seconds : undefined}
          className="text-[13px]"
        />
        {canOpen && (
          <>
            <Icon
              name="chevronRight"
              className={cn(
                "size-3.5 text-neutral-400 transition-transform duration-200",
                open && "rotate-90",
              )}
            />
            {/* one target over the whole row, since the status itself is not a button */}
            <button
              type="button"
              aria-expanded={open}
              aria-label={open ? "Hide steps" : "Show steps"}
              onClick={() => setOpen((v) => !v)}
              className={cn(
                "absolute inset-0 cursor-pointer rounded-lg",
                focusRing,
              )}
            />
          </>
        )}
      </div>
      <AnimatePresence initial={false}>
        {canOpen && open && (
          <motion.div
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <ol className="flex flex-col pt-2 pb-1 pl-[5px]">
              {steps.map((step, i) => (
                <motion.li
                  key={step}
                  initial={reduceMotion ? false : { opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: i * 0.04 }}
                  className="relative pb-2.5 pl-6 text-[13px] leading-5 text-neutral-500 last:pb-0 dark:text-neutral-400"
                >
                  {i < steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-[17px] bottom-[-3px] left-[4.5px] w-px bg-neutral-200 dark:bg-neutral-700"
                    />
                  )}
                  {/* a filled tick reads as done, where an empty ring would read as still to come */}
                  <span
                    aria-hidden="true"
                    className="absolute top-[3px] -left-[2px] flex size-3.5 items-center justify-center rounded-full bg-neutral-200 text-neutral-600 dark:bg-neutral-700 dark:text-neutral-200"
                  >
                    <svg viewBox="0 0 16 16" fill="none" className="size-2.5">
                      <path
                        d="M4 8.5l2.5 2.25L12 5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  {step}
                </motion.li>
              ))}
            </ol>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ModelPicker({
  models,
  value,
  onChange,
}: {
  models: Model[];
  value: string;
  onChange: (id: string) => void;
}) {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const current = models.find((m) => m.id === value) ?? models[0];

  React.useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!current) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-8 cursor-pointer items-center gap-1 rounded-[10px] px-2.5 text-[13px] font-medium text-neutral-800 hover:bg-black/[0.04] active:scale-[0.97] dark:text-neutral-100 dark:hover:bg-white/[0.06]",
          press,
          focusRing,
        )}
      >
        {current.name}
        <Icon
          name="chevronDown"
          className={cn(
            "text-neutral-400 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label="Model"
            initial={reduceMotion ? false : { opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="absolute top-full left-0 z-30 mt-1 w-60 origin-top-left rounded-xl bg-white p-1 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_12px_32px_-12px_rgb(0_0_0/0.25)] dark:bg-[#1E1E21] dark:shadow-[0_12px_32px_-12px_rgb(0_0_0/0.8)]"
          >
            <p className="px-2.5 pt-1.5 pb-1 text-xs text-neutral-400 dark:text-neutral-500">
              Model
            </p>
            {models.map((model) => {
              const selected = model.id === current.id;
              return (
                <button
                  key={model.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    onChange(model.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors duration-150 hover:bg-black/[0.04] dark:hover:bg-white/[0.05]",
                    focusRing,
                  )}
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-[13px] leading-5 font-medium text-neutral-900 dark:text-white">
                      {model.name}
                    </span>
                    {model.description && (
                      <span className="text-xs leading-4 text-neutral-500 dark:text-neutral-400">
                        {model.description}
                      </span>
                    )}
                  </span>
                  {selected && (
                    <Icon
                      name="check"
                      className="size-3.5 text-neutral-900 dark:text-white"
                    />
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function VoiceMode({ onClose }: { onClose: () => void }) {
  const [state, setState] = React.useState<VoiceOrbState>("listening");
  const mic = useMicLevel(state === "listening");
  const speech = useSpeechLevel(state === "speaking");
  const breath = useSpeechLevel(state === "listening");
  // a quiet room still breathes a little, so the orb never sits as a flat disc
  const listening = Math.max(mic, 0.12 + breath * 0.15);

  React.useEffect(() => {
    if (state !== "speaking") return;
    const timer = setTimeout(() => setState("listening"), 3500);
    return () => clearTimeout(timer);
  }, [state]);

  const caption = {
    idle: "Tap to talk",
    listening: "Listening",
    speaking: "Speaking, tap to cut in",
  }[state];

  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 p-6">
      <VoiceOrb
        state={state}
        level={state === "listening" ? listening : speech}
        onStart={() => setState("listening")}
        onStop={() => setState("speaking")}
        onInterrupt={() => setState("listening")}
      />
      <p
        className="text-sm text-neutral-500 dark:text-neutral-400"
        aria-live="polite"
      >
        {caption}
      </p>
      <button
        type="button"
        onClick={onClose}
        className={cn(
          "h-8 cursor-pointer rounded-[10px] bg-black/[0.04] px-3.5 text-[13px] font-medium text-neutral-700 hover:bg-black/[0.07] dark:bg-white/[0.06] dark:text-neutral-200 dark:hover:bg-white/[0.09]",
          press,
          focusRing,
        )}
      >
        End voice
      </button>
    </div>
  );
}

const row =
  "flex h-8 w-full items-center gap-2.5 rounded-lg px-2 text-[13px] transition-colors duration-150";

function Sidebar({
  name,
  logo,
  user,
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
}: {
  name: string;
  logo?: React.ReactNode;
  user: User;
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}) {
  const [query, setQuery] = React.useState("");
  const shown = conversations.filter((c) =>
    c.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const newest = conversations.reduce(
    (max, c) => Math.max(max, c.updatedAt),
    0,
  );
  const groups = [
    { label: "Today", items: shown.filter((c) => newest - c.updatedAt < DAY) },
    {
      label: "Earlier",
      items: shown.filter((c) => newest - c.updatedAt >= DAY),
    },
  ].filter((group) => group.items.length);
  const [fadeList, fadeStyle] = useEdgeFade(20);
  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");

  return (
    <nav aria-label="Conversations" className="flex h-full w-[248px] flex-col">
      {/* the fixed sidebar toggle sits at the start of this row, so it never moves */}
      <div className="flex h-[52px] shrink-0 items-center gap-2 pr-3 pl-[50px]">
        {logo ?? <Flower />}
        <span className="truncate text-[13px] font-semibold text-neutral-900 dark:text-white">
          {name}
        </span>
      </div>

      <div className="flex flex-col gap-px px-2 pb-2">
        <button
          type="button"
          onClick={onNew}
          className={cn(
            row,
            "cursor-pointer font-medium text-neutral-800 hover:bg-black/[0.04] dark:text-neutral-100 dark:hover:bg-white/[0.05]",
            press,
            focusRing,
          )}
        >
          <Icon
            name="compose"
            className="text-neutral-500 dark:text-neutral-400"
          />
          New chat
        </button>
        <label
          className={cn(
            row,
            "text-neutral-500 focus-within:bg-black/[0.04] hover:bg-black/[0.04] dark:text-neutral-400 dark:focus-within:bg-white/[0.05] dark:hover:bg-white/[0.05]",
          )}
        >
          <Icon name="search" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search chats"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-neutral-900 outline-none placeholder:text-neutral-500 dark:text-white dark:placeholder:text-neutral-400"
          />
        </label>
      </div>

      <div
        ref={fadeList}
        style={fadeStyle}
        className="min-h-0 flex-1 overflow-y-auto px-2 pb-3"
      >
        <div>
          {groups.length === 0 && (
            <p className="px-2 py-2 text-[13px] text-neutral-400 dark:text-neutral-500">
              No chats found
            </p>
          )}
          {groups.map((group) => (
            <div key={group.label} className="mt-5 first:mt-2">
              <p className="px-2 pb-2 text-xs text-neutral-400 dark:text-neutral-500">
                {group.label}
              </p>
              <ul className="flex flex-col gap-px">
                <AnimatePresence initial={false}>
                  {group.items.map((conversation) => {
                    const active = conversation.id === activeId;
                    return (
                      <motion.li
                        key={conversation.id}
                        layout="position"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.18 }}
                        className="group/row relative"
                      >
                        <button
                          type="button"
                          onClick={() => onSelect(conversation.id)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            row,
                            "cursor-pointer pr-8",
                            focusRing,
                            active
                              ? "bg-black/[0.05] text-neutral-900 dark:bg-white/[0.07] dark:text-white"
                              : "text-neutral-600 group-hover/row:bg-black/[0.04] group-hover/row:text-neutral-900 dark:text-neutral-400 dark:group-hover/row:bg-white/[0.05] dark:group-hover/row:text-white",
                          )}
                        >
                          <span className="truncate">{conversation.title}</span>
                        </button>
                        <IconButton
                          size="sm"
                          label={`Delete ${conversation.title}`}
                          onClick={() => onDelete(conversation.id)}
                          className="absolute top-1/2 right-1 size-6 -translate-y-1/2 rounded-md opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 hover:bg-red-500/10 hover:text-red-600 dark:hover:bg-red-400/10 dark:hover:text-red-400 [@media(hover:none)]:opacity-100 [&_svg]:size-3.5"
                        >
                          <Icon name="trash" />
                        </IconButton>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="shrink-0 p-2">
        <div className="flex h-10 items-center gap-2.5 rounded-lg px-2 transition-colors duration-150 hover:bg-black/[0.04] dark:hover:bg-white/[0.05]">
          {user.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework agnostic
            <img
              src={user.avatar}
              alt=""
              className="size-6 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-[10px] font-semibold text-neutral-700 dark:bg-white/[0.1] dark:text-neutral-200">
              {initials}
            </span>
          )}
          <span className="truncate text-[13px] font-medium text-neutral-900 dark:text-white">
            {user.name}
          </span>
          {user.detail && (
            <span className="ml-auto shrink-0 rounded-md bg-black/[0.05] px-1.5 py-0.5 text-[11px] font-medium text-neutral-500 dark:bg-white/[0.07] dark:text-neutral-400">
              {user.detail}
            </span>
          )}
        </div>
      </div>
    </nav>
  );
}

function AiChat({
  name = "Assistant",
  logo,
  user = DEFAULT_USER,
  greeting = ["Hi there,", "what should we work on?"],
  suggestions = DEFAULT_SUGGESTIONS,
  models = DEFAULT_MODELS,
  initialConversations = DEMO_CONVERSATIONS,
  respond = demoRespond,
  className,
  onKeyDown,
  ...props
}: AiChatProps) {
  const reduceMotion = useReducedMotion();
  const composerId = React.useId();
  const [conversations, setConversations] =
    React.useState(initialConversations);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [model, setModel] = React.useState(models[0]?.id ?? "");
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const [draft, setDraft] = React.useState("");
  const [files, setFiles] = React.useState<File[]>([]);
  const [trayKey, setTrayKey] = React.useState(0);
  const [streamingReply, setStreamingReply] = React.useState<string | null>(
    null,
  );
  const [voice, setVoice] = React.useState(false);
  const [showJump, setShowJump] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const threadRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const streamingIn = React.useRef<string | null>(null);
  const pinned = React.useRef(true);
  const [fadeThread, threadFadeStyle] = useEdgeFade();
  const setThread = React.useCallback(
    (el: HTMLDivElement | null) => {
      threadRef.current = el;
      fadeThread(el);
    },
    [fadeThread],
  );

  const active = conversations.find((c) => c.id === activeId) ?? null;
  const messages = React.useMemo(() => active?.messages ?? [], [active]);
  const streaming = streamingReply !== null;
  const empty = messages.length === 0;
  const lastReplyId = [...messages]
    .reverse()
    .find((m) => m.role === "assistant")?.id;

  React.useEffect(() => () => abortRef.current?.abort(), []);

  // a narrow block starts with the sidebar tucked away
  React.useEffect(() => {
    const root = rootRef.current;
    if (root && root.clientWidth < 760) setSidebarOpen(false);
  }, []);

  // follow new text only while the reader is already at the bottom
  React.useEffect(() => {
    const thread = threadRef.current;
    if (thread && pinned.current) thread.scrollTop = thread.scrollHeight;
  }, [messages]);

  function resizeInput() {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 160)}px`;
  }

  function closeSidebarIfNarrow() {
    if ((rootRef.current?.clientWidth ?? 0) < 760) setSidebarOpen(false);
  }

  function updateMessage(
    conversationId: string,
    messageId: string,
    change: (m: Message) => Message,
  ) {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId ? change(m) : m,
              ),
            }
          : c,
      ),
    );
  }

  function jumpToLatest() {
    const thread = threadRef.current;
    thread?.scrollTo({
      top: thread.scrollHeight,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  function open(id: string | null) {
    setActiveId(id);
    setVoice(false);
    setShowJump(false);
    pinned.current = true;
    closeSidebarIfNarrow();
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function remove(id: string) {
    // deleting the chat that is still replying stops the reply, whichever chat is open
    if (id === streamingIn.current) abortRef.current?.abort();
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (id === activeId) setActiveId(null);
  }

  async function stream(
    conversationId: string,
    replyId: string,
    prompt: string,
    sent: File[],
    history: Message[],
  ) {
    const controller = new AbortController();
    abortRef.current = controller;
    streamingIn.current = conversationId;
    setStreamingReply(replyId);
    pinned.current = true;
    const started = clock();
    try {
      for await (const chunk of respond({
        prompt,
        files: sent,
        model,
        history,
        signal: controller.signal,
      })) {
        updateMessage(conversationId, replyId, (m) =>
          typeof chunk === "string"
            ? { ...m, text: m.text + chunk }
            : { ...m, thinking: [...(m.thinking ?? []), chunk.thinking] },
        );
      }
    } catch {
      // a stopped reply keeps whatever arrived before it stopped
    } finally {
      const seconds = Math.max(1, Math.round((clock() - started) / 1000));
      setStreamingReply(null);
      abortRef.current = null;
      streamingIn.current = null;
      updateMessage(conversationId, replyId, (m) => ({
        ...m,
        text: m.text.trim() || "Stopped.",
        thoughtFor: seconds,
      }));
    }
  }

  function send(text = draft) {
    const prompt = text.trim();
    if (!prompt || streaming) return;
    const sent = files;
    const replyId = crypto.randomUUID();
    const userMessage: Message = {
      id: `${replyId}-user`,
      role: "user",
      text: prompt,
      files: sent.map((f) => f.name),
    };
    const reply: Message = { id: replyId, role: "assistant", text: "" };
    // the newest conversation is always one tick ahead of the rest, which is all the ordering needs
    const latest =
      conversations.reduce((max, c) => Math.max(max, c.updatedAt), 0) + 1;
    const history = active?.messages ?? [];
    const conversationId = activeId ?? crypto.randomUUID();

    setConversations((prev) => {
      const current = prev.find((c) => c.id === conversationId);
      // the conversation you just used moves to the top of the list
      return [
        {
          id: conversationId,
          title: current?.title ?? titleFrom(prompt),
          updatedAt: latest,
          messages: [...(current?.messages ?? []), userMessage, reply],
        },
        ...prev.filter((c) => c.id !== conversationId),
      ];
    });
    setActiveId(conversationId);
    setDraft("");
    setFiles([]);
    setTrayKey((k) => k + 1);
    requestAnimationFrame(resizeInput);
    stream(conversationId, replyId, prompt, sent, history);
  }

  function regenerate(replyId: string) {
    if (!active || streaming) return;
    const index = active.messages.findIndex((m) => m.id === replyId);
    const question = active.messages
      .slice(0, index)
      .reverse()
      .find((m) => m.role === "user");
    if (!question) return;
    updateMessage(active.id, replyId, (m) => ({
      ...m,
      text: "",
      thinking: undefined,
      thoughtFor: undefined,
      feedback: undefined,
    }));
    stream(
      active.id,
      replyId,
      question.text,
      [],
      active.messages.slice(0, index),
    );
  }

  const animate = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        transition: enter,
      };

  // one composer that glides from the middle of a new chat down to the bottom once it starts
  const composer = (
    <motion.div
      layoutId={reduceMotion ? undefined : `${composerId}-composer`}
      transition={slide}
      className="w-full"
    >
      <AttachmentTray
        key={trayKey}
        onFilesChange={setFiles}
        className="max-w-none rounded-[16px] bg-black/[0.035] shadow-none transition-colors focus-within:bg-black/[0.05] dark:bg-white/[0.045] dark:shadow-none dark:focus-within:bg-white/[0.06]"
        actions={
          <div className="flex items-center gap-1">
            <IconButton label="Voice mode" onClick={() => setVoice(true)}>
              <Icon name="voice" />
            </IconButton>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.button
                key={streaming ? "stop" : "send"}
                type="button"
                aria-label={streaming ? "Stop" : "Send"}
                title={streaming ? "Stop (Esc)" : "Send (Enter)"}
                onClick={() => (streaming ? abortRef.current?.abort() : send())}
                disabled={!streaming && !draft.trim()}
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, scale: 0.7, filter: "blur(3px)" }
                }
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={
                  reduceMotion
                    ? undefined
                    : { opacity: 0, scale: 0.7, filter: "blur(3px)" }
                }
                transition={pop}
                className={cn(
                  // the one orange thing in the block, and only when it can be pressed
                  "flex size-8 cursor-pointer items-center justify-center rounded-[10px] bg-[#FC4C01] text-white hover:bg-[#ff5a12] disabled:cursor-default disabled:bg-black/[0.06] disabled:text-neutral-400 dark:disabled:bg-white/[0.08] dark:disabled:text-neutral-500",
                  streaming &&
                    "bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200",
                  press,
                  focusRing,
                )}
              >
                {streaming ? (
                  <span className="size-2.5 rounded-[3px] bg-current" />
                ) : (
                  <Icon name="up" className="[&_path]:stroke-[1.75]" />
                )}
              </motion.button>
            </AnimatePresence>
          </div>
        }
      >
        <textarea
          ref={inputRef}
          rows={empty ? 2 : 1}
          value={draft}
          placeholder="Ask anything"
          aria-label="Message"
          onChange={(e) => {
            setDraft(e.target.value);
            resizeInput();
          }}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              send();
            }
          }}
          className="block w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[14px] leading-relaxed text-neutral-900 outline-none placeholder:text-neutral-400 dark:text-white dark:placeholder:text-neutral-500"
        />
      </AttachmentTray>
    </motion.div>
  );

  return (
    <div
      ref={rootRef}
      data-slot="ai-chat"
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key === "Escape" && streaming) abortRef.current?.abort();
      }}
      className={cn(
        "@container relative flex h-[680px] w-full max-w-6xl overflow-hidden rounded-[28px] bg-neutral-100 p-2 dark:bg-[#0C0C0E]",
        className,
      )}
      {...props}
    >
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.div
            key="sidebar"
            className="absolute inset-y-2 left-2 z-20 shrink-0 overflow-hidden rounded-[20px] bg-neutral-100 @min-[760px]:relative @min-[760px]:inset-auto @min-[760px]:rounded-none dark:bg-[#0C0C0E]"
            initial={reduceMotion ? false : { width: 0 }}
            animate={{ width: 248 }}
            exit={reduceMotion ? undefined : { width: 0 }}
            transition={slide}
          >
            <Sidebar
              name={name}
              logo={logo}
              user={user}
              conversations={conversations}
              activeId={activeId}
              onSelect={open}
              onNew={() => open(null)}
              onDelete={remove}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* fixed in one place; only the panels move around it */}
      <div className="absolute top-[18px] left-4 z-30 flex items-center gap-1">
        <IconButton
          label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen((v) => !v)}
        >
          <Icon
            name="sidebar"
            filled={sidebarOpen ? "sidebarPane" : undefined}
          />
        </IconButton>
        <AnimatePresence initial={false}>
          {!sidebarOpen && (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0, scale: 0.8 }}
              transition={pop}
            >
              <IconButton label="New chat" onClick={() => open(null)}>
                <Icon name="compose" />
              </IconButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <section className="relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:bg-[#161618] dark:shadow-none">
        <motion.header
          className="flex h-[52px] shrink-0 items-center gap-1 pr-3"
          initial={false}
          animate={{ paddingLeft: sidebarOpen ? 10 : 84 }}
          transition={reduceMotion ? { duration: 0 } : slide}
        >
          {models.length > 1 ? (
            <ModelPicker models={models} value={model} onChange={setModel} />
          ) : (
            <span className="px-3 font-runde text-sm font-semibold">
              {name}
            </span>
          )}
        </motion.header>

        <div className="relative min-h-0 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            {voice ? (
              <motion.div
                key="voice"
                className="absolute inset-0"
                initial={
                  reduceMotion ? false : { opacity: 0, filter: "blur(6px)" }
                }
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={
                  reduceMotion ? undefined : { opacity: 0, filter: "blur(6px)" }
                }
              >
                <VoiceMode onClose={() => setVoice(false)} />
              </motion.div>
            ) : empty ? (
              <motion.div
                key={`empty-${activeId ?? "new"}`}
                className="absolute inset-0 flex flex-col items-center justify-center overflow-y-auto px-6 pb-10"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <div className="flex w-full max-w-2xl flex-col items-center">
                  <h3 className="text-center font-runde text-[28px] leading-[1.1] font-bold tracking-[-0.035em] text-balance text-neutral-900 dark:text-white">
                    <span className="text-neutral-400 dark:text-neutral-500">
                      {greeting[0]}
                    </span>
                    <br />
                    {greeting[1]}
                  </h3>
                  <div className="mt-7 w-full">{composer}</div>
                  <div className="mt-3 grid w-full grid-cols-1 gap-2 @min-[620px]:grid-cols-3">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion.title}
                        type="button"
                        onClick={() => send(suggestion.prompt)}
                        className={cn(
                          "group/card flex cursor-pointer flex-col items-start gap-3 rounded-[14px] bg-black/[0.025] p-3 text-left hover:bg-black/[0.045] active:scale-[0.98] dark:bg-white/[0.03] dark:hover:bg-white/[0.055]",
                          press,
                          focusRing,
                        )}
                      >
                        {suggestion.icon && (
                          <span className="flex size-7 items-center justify-center rounded-lg bg-black/[0.04] text-neutral-500 transition-colors duration-150 group-hover/card:bg-black/[0.06] group-hover/card:text-neutral-900 dark:bg-white/[0.06] dark:text-neutral-400 dark:group-hover/card:bg-white/[0.09] dark:group-hover/card:text-white">
                            {suggestion.icon}
                          </span>
                        )}
                        <span className="flex flex-col gap-0.5">
                          <span className="text-[13px] font-medium text-neutral-900 dark:text-white">
                            {suggestion.title}
                          </span>
                          <span className="text-xs text-neutral-500 dark:text-neutral-400">
                            {suggestion.description}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={activeId ?? "new"}
                className="absolute inset-0 flex flex-col"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <div
                  ref={setThread}
                  style={threadFadeStyle}
                  role="log"
                  aria-live="polite"
                  aria-busy={streaming}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    pinned.current =
                      el.scrollHeight - el.scrollTop - el.clientHeight < 48;
                    setShowJump(!pinned.current);
                  }}
                  className="min-h-0 flex-1 overflow-y-auto px-6"
                >
                  <div className="mx-auto flex max-w-2xl flex-col gap-8 py-6">
                    {messages.map((message) => {
                      if (message.role === "user") {
                        return (
                          <motion.div
                            key={message.id}
                            {...animate}
                            className="flex flex-col items-end gap-1.5"
                          >
                            {!!message.files?.length && (
                              <div className="flex flex-wrap justify-end gap-1">
                                {message.files.map((file) => (
                                  <span
                                    key={file}
                                    className="max-w-48 truncate rounded-lg bg-black/[0.04] px-2.5 py-1 text-xs text-neutral-500 dark:bg-white/[0.06] dark:text-neutral-400"
                                  >
                                    {file}
                                  </span>
                                ))}
                              </div>
                            )}
                            <p className="max-w-[80%] rounded-[16px] rounded-br-[6px] bg-neutral-100 px-3.5 py-2 text-[14.5px] leading-relaxed whitespace-pre-wrap text-neutral-900 dark:bg-white/[0.06] dark:text-neutral-100">
                              {message.text}
                            </p>
                          </motion.div>
                        );
                      }

                      const live = message.id === streamingReply;
                      const isLast = message.id === lastReplyId;
                      return (
                        <motion.div
                          key={message.id}
                          {...animate}
                          className="group/reply flex flex-col gap-3"
                        >
                          {(live || message.thoughtFor !== undefined) && (
                            <ReplyStatus
                              phase={
                                !live
                                  ? "done"
                                  : message.text
                                    ? "writing"
                                    : "thinking"
                              }
                              steps={message.thinking ?? []}
                              seconds={message.thoughtFor}
                            />
                          )}
                          {message.text && (
                            <Markdown text={message.text} live={live} />
                          )}
                          {/* actions appear once the reply has finished; the latest reply keeps them visible */}
                          {message.text && !live && (
                            <div
                              className={cn(
                                "-ml-1.5 flex items-center gap-0.5 transition-opacity duration-150 group-hover/reply:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100",
                                isLast ? "opacity-100" : "opacity-0",
                              )}
                            >
                              <CopyButton
                                text={message.text}
                                label="Copy reply"
                              />
                              {isLast && (
                                <IconButton
                                  size="sm"
                                  label="Regenerate"
                                  disabled={streaming}
                                  onClick={() => regenerate(message.id)}
                                >
                                  <Icon name="retry" />
                                </IconButton>
                              )}
                              {(["up", "down"] as const).map((vote) => {
                                const chosen = message.feedback === vote;
                                return (
                                  <IconButton
                                    key={vote}
                                    size="sm"
                                    label={
                                      vote === "up" ? "Good reply" : "Bad reply"
                                    }
                                    aria-pressed={chosen}
                                    onClick={() =>
                                      active &&
                                      updateMessage(
                                        active.id,
                                        message.id,
                                        (m) => ({
                                          ...m,
                                          feedback: chosen ? undefined : vote,
                                        }),
                                      )
                                    }
                                    className={cn(
                                      chosen &&
                                        "text-neutral-900 dark:text-white",
                                    )}
                                  >
                                    <Icon name="thumb" flip={vote === "down"} />
                                  </IconButton>
                                );
                              })}
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                </div>

                <div className="shrink-0 px-6 pb-3">
                  <div className="relative mx-auto w-full max-w-2xl">
                    <AnimatePresence>
                      {showJump && (
                        <motion.button
                          type="button"
                          aria-label="Jump to latest"
                          title="Jump to latest"
                          onClick={jumpToLatest}
                          initial={
                            reduceMotion
                              ? false
                              : { opacity: 0, y: 6, scale: 0.9 }
                          }
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={
                            reduceMotion
                              ? undefined
                              : { opacity: 0, y: 6, scale: 0.9 }
                          }
                          transition={pop}
                          className={cn(
                            "absolute -top-11 left-1/2 z-10 -ml-4 flex size-8 cursor-pointer items-center justify-center rounded-full bg-white text-neutral-600 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.15)] hover:text-neutral-900 dark:bg-[#232326] dark:text-neutral-300 dark:shadow-[0_2px_8px_-2px_rgb(0_0_0/0.6)] dark:hover:text-white",
                            focusRing,
                          )}
                        >
                          <Icon name="down" />
                        </motion.button>
                      )}
                    </AnimatePresence>
                    {composer}
                    <p className="pt-2 text-center text-[11px] text-neutral-400 dark:text-neutral-500">
                      Answers can be wrong. Check anything important.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}

export {
  AiChat,
  demoRespond,
  type AiChatProps,
  type Chunk,
  type Conversation,
  type Message,
  type Model,
  type Respond,
  type RespondInput,
  type Suggestion,
  type User,
};
export default AiChat;
