import { useState, type ImgHTMLAttributes, type ReactNode } from "react";

type NewsImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "onError"> & {
  /** Addresses to try in order (see newsImageSources). */
  sources: string[];
  /** Rendered when every address failed or there is none. */
  fallback?: ReactNode;
  onAllFailed?: () => void;
};

/** Shows the scraper's original image URL and falls back to the API copy if it fails to load. */
export default function NewsImage({ sources, fallback = null, onAllFailed, ...img }: NewsImageProps) {
  const [index, setIndex] = useState(0);
  const src = sources[index];
  if (!src) return <>{fallback}</>;
  return (
    <img
      {...img}
      src={src}
      referrerPolicy="no-referrer"
      onError={() => {
        const next = index + 1;
        setIndex(next);
        if (next >= sources.length) onAllFailed?.();
      }}
    />
  );
}
