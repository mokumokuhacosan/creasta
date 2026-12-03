import { useState, useEffect } from "react";

export function usePreviewMaxLength() {
  const [maxLength, setMaxLength] = useState<number>(60);

  useEffect(() => {
    const updateMaxLength = () => {
      if (window.innerWidth < 640) {
        setMaxLength(10);
      } else if (window.innerWidth < 1024) {
        setMaxLength(20);
      } else {
        setMaxLength(30);
      }
    };

    updateMaxLength();
    window.addEventListener("resize", updateMaxLength);
    return () => window.removeEventListener("resize", updateMaxLength);
  }, []);

  return maxLength;
}

export function formatPreviewText(
  rawText: string | null | undefined,
  maxLength: number,
  emptyFallback = ""
): string {
  const normalized = (rawText ?? "").replace(/\s+/g, " ").trim();
  if (!normalized) return emptyFallback;
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength)}...`;
}