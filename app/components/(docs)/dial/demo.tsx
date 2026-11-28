"use client";

import Dial from "@/components/pro/dial";

export default function DialDemo() {
  return (
    <div className="flex h-full items-center justify-center p-6">
      <Dial label="Volume" defaultValue={40} format={(v) => `${v}%`} />
    </div>
  );
}
