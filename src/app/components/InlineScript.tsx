"use client";

import { useRef } from "react";
import { useServerInsertedHTML } from "next/navigation";

export function InlineScript({ html }: { html: string }) {
  const isInsertedRef = useRef(false);

  useServerInsertedHTML(() => {
    if (isInsertedRef.current) return null;
    isInsertedRef.current = true;
    return (
      <script
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  });

  return null;
}