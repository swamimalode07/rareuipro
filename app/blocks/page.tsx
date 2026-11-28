import type { Metadata } from "next";
import BlockCard from "@/components/blocks-gallery/BlockCard";
import Footer from "@/components/Footer";
import GooeyNavbar from "@/components/GooeyNavbar";
import { blocks } from "@/lib/components";

export const metadata: Metadata = {
  title: "Blocks",
  description:
    "Ready-made Rare UI Pro sections built from the same animated components. Install them with the shadcn CLI.",
  alternates: {
    canonical: "/blocks",
  },
};

export default function BlocksPage() {
  return (
    <>
      <GooeyNavbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-24 pt-32 sm:px-6 md:pt-40">
        <header className="flex flex-col items-center gap-4 text-center">
          <h1 className="text-balance font-runde text-4xl font-bold leading-[0.95] tracking-[-0.04em] sm:text-5xl">
            Ready-made blocks,
            <br />
            <span className="text-black/40 dark:text-white/45">
              made to drop in.
            </span>
          </h1>
          <p className="max-w-lg text-balance text-sm font-medium text-muted-foreground sm:text-base">
            Whole sections built from the components, wired up and working. Add
            one with the shadcn CLI and swap in your own data.
          </p>
        </header>

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2">
          {blocks.map((block) => (
            <BlockCard key={block.href} block={block} />
          ))}
        </div>
      </main>

      <Footer />
    </>
  );
}
