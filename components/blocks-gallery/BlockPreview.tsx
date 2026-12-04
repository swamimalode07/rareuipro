"use client";

import AiChat from "@/components/blocks/ai-chat";

const PREVIEWS: Record<string, React.ReactNode> = {
  "ai-chat": <AiChat />,
};

export default function BlockPreview({ registry }: { registry: string }) {
  return PREVIEWS[registry] ?? null;
}
