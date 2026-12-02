"use client";
export function usePreviewMaxLength(): number {
  return 20;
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