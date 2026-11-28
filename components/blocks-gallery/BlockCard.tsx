import GalleryCard from "@/components/gallery/GalleryCard";
import type { ComponentItem } from "@/lib/components";
import BlockPreview from "./BlockPreview";

export default function BlockCard({ block }: { block: ComponentItem }) {
  return (
    <GalleryCard
      href={block.href}
      title={block.name}
      badge={block.isNew ? "New" : undefined}
      description={block.description}
      media={
        // a scaled, inert copy of the live block, so the card shows the real thing
        <div
          inert
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#F5F5F7] dark:bg-[#0E0E0E]"
        >
          <div className="w-[1100px] shrink-0 scale-[0.38]">
            <BlockPreview registry={block.registry ?? ""} />
          </div>
        </div>
      }
    />
  );
}
