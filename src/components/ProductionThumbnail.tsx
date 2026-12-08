import { useEffect, useState } from 'react';
import type { ProductionEntry } from '../renderer/types';
import { renderProductionThumbnail } from '../renderer/thumbnailCache';

interface ProductionThumbnailProps {
  entry: ProductionEntry;
  className?: string;
  maxWidth?: number;
}

export function ProductionThumbnail({
  entry,
  className = '',
  maxWidth = 640,
}: ProductionThumbnailProps) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    renderProductionThumbnail(entry, maxWidth)
      .then((dataUrl) => {
        if (active) setSrc(dataUrl);
      })
      .catch(() => {
        // graceful typographic fallback handled below
      });
    return () => {
      active = false;
    };
  }, [entry, maxWidth]);

  if (!src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#14141A] text-center px-4 ${className}`}
      >
        <span className="font-mono text-xs text-[#E5A93B]">{entry.manifest.code}</span>
        <span className="font-editorial text-sm text-[#D4D4D8] mt-1">{entry.manifest.title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`Still frame from ${entry.manifest.title}`}
      className={`object-cover ${className}`}
      loading="lazy"
    />
  );
}
