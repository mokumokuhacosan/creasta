"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_SETTINGS,
  LAYOUT_PRESETS,
  loadSettings,
  type FontSetting,
} from "@/lib/setting";

type SandaiReaderProps = {
  topics: string[];
  durationMinutes: number;
  wordCount: number;
  createdAtLabel: string;
  content: string;
};

export function SandaiReader({
  topics,
  durationMinutes,
  wordCount,
  createdAtLabel,
  content,
}: SandaiReaderProps) {
  const [settings, setSettings] = useState<FontSetting>(DEFAULT_SETTINGS);

  useEffect(() => {
    setSettings(loadSettings());
  }, []);

  const layoutPreset = LAYOUT_PRESETS[settings.preset];
  const lineHeightPx = settings.fontSize * layoutPreset.lineHeight;
  const isManuscript = settings.preset === "manuscript";

  return (
    <article className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">{topics.join("・")}</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {createdAtLabel} / {durationMinutes}分 / {wordCount}字
        </p>
      </header>
      <div
        className="min-h-96 whitespace-pre-wrap rounded-md border border-zinc-300 p-4 dark:border-zinc-700"
        style={{
          fontSize: settings.fontSize,
          backgroundColor: layoutPreset.backgroundColor,
          color: layoutPreset.color,
          fontFamily: layoutPreset.fontFamily,
          lineHeight: layoutPreset.lineHeight,
          letterSpacing: layoutPreset.letterSpacing,
          backgroundImage: isManuscript
            ? `repeating-linear-gradient(
                transparent 0,
                transparent ${lineHeightPx - 1}px,
                rgba(120, 113, 108, 0.25) ${lineHeightPx - 1}px,
                rgba(120, 113, 108, 0.25) ${lineHeightPx}px
              )`
            : undefined,
          backgroundAttachment: "local",
          backgroundPosition: "0 16px",
        }}
      >
        {content}
      </div>
    </article>
  );
}