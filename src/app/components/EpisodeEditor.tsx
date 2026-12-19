"use client";

import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useEffect,
  type SubmitEvent,
} from "react";

import {
  loadSettings,
  saveSettings,
  DEFAULT_SETTINGS,
  LAYOUT_PRESETS,
  type FontSetting,
  type PresetName,
} from "@/lib/setting";

export type EpisodeEditorInitialData = {
  id?: string;
  episodeNumber: number;
  title: string;
  content: string;
};

type EpisodeEditorProps = {
  novelTitle: string;
  initialData: EpisodeEditorInitialData;
  isSaving?: boolean;
  errorMessage?: string;
  successMessage?: string;
  onSave: (data: {
    episodeNumber: number;
    title: string;
    content: string;
  }) => void;
  onChangeDraft?: (data: {
    episodeNumber: number;
    title: string;
    content: string;
  }) => void;
  onMoveEpisode: (
    delta: number,
    data: {
      episodeNumber: number;
      title: string;
      content: string;
    }
  ) => void;
};

function calcMetrics(text: string) {
  const normalized = text.replace(/\r\n/g, "\n");
  const wordCount = normalized.replace(/\s+/g, "").length;

  let dialogueChars = 0;
  const matches = normalized.matchAll(/「([^」]*)」/g);
  for (const match of matches) {
    dialogueChars += (match[1] ?? "").replace(/\s+/g, "").length;
  }

  const dialogueRatio =
    wordCount > 0 ? Math.min(100, (dialogueChars / wordCount) * 100) : 0;

  return { wordCount, dialogueRatio };
}

const SMALL = 14;
const MIDDLE = 16;
const BIG = 20;
let cachedSettings: FontSetting | null = null;

export function EpisodeEditor({
  novelTitle,
  initialData,
  isSaving = false,
  errorMessage,
  successMessage,
  onSave,
  onMoveEpisode,
  onChangeDraft,
}: EpisodeEditorProps) {
  const [episodeNumber, setEpisodeNumber] = useState<number>(
    initialData.episodeNumber
  );
  const [title, setTitle] = useState<string>(initialData.title);
  const [content, setContent] = useState<string>(initialData.content);
  const [settings, setSettings] = useState<FontSetting>(
    () => cachedSettings ?? DEFAULT_SETTINGS
  );

  const metrics = useMemo(() => calcMetrics(content), [content]);
  const titleTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    const el = titleTextareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

  useEffect(() => {
    const loadedSettings = loadSettings();
    cachedSettings = loadedSettings;
    setSettings(loadedSettings);
  }, []);

  const notifyDraft = (
    nextEpisodeNumber: number,
    nextTitle: string,
    nextContent: string
  ) => {
    onChangeDraft?.({
      episodeNumber: nextEpisodeNumber,
      title: nextTitle,
      content: nextContent,
    });
  };

  const handleMoveEpisode = (delta: number) => {
    onMoveEpisode(delta, {
      episodeNumber,
      title,
      content,
    });
  };

  const handleTitleChange = (value: string) => {
    setTitle(value);
    notifyDraft(episodeNumber, value, content);
  };

  const handleContentChange = (value: string) => {
    setContent(value);
    notifyDraft(episodeNumber, title, value);
  };

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSave({
      episodeNumber,
      title,
      content,
    });
  };

  const handleFontSizeChange = (value: number) => {
    const nextSetting: FontSetting = { ...settings, fontSize: value };
    cachedSettings = nextSetting;
    setSettings(nextSetting);
    saveSettings(nextSetting);
  };

  const handlePresetChange = (preset: PresetName) => {
    const nextSetting: FontSetting = { ...settings, preset };
    cachedSettings = nextSetting;
    setSettings(nextSetting);
    saveSettings(nextSetting);
  };

  const layoutPreset = LAYOUT_PRESETS[settings.preset];
  const presetButtonClassName = (preset: PresetName) =>
    `px-2 py-1 text-xs transition-colors ${settings.preset === preset
      ? "font-semibold text-zinc-900 underline underline-offset-4 dark:text-zinc-100"
      : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
    }`;
  const lineHeightPx = settings.fontSize * layoutPreset.lineHeight;
  const isManuscript = settings.preset === "manuscript";

  return (
    <form
      onSubmit={handleSubmit}
      className="min-w-0 space-y-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800">
        <div className="min-w-0">
          <p className="mt-0.5 min-w-0 break-words [overflow-wrap:anywhere] text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            第{episodeNumber}話（編集中）
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-zinc-600 dark:text-zinc-400">
          <span>
            本文:{" "}
            <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
              {metrics.wordCount.toLocaleString()}
            </strong>
            字
          </span>
          <span>
            セリフ比率:{" "}
            <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
              {metrics.dialogueRatio.toFixed(1)}%
            </strong>
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[240px_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            話数
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSaving || episodeNumber <= 1}
              onClick={() => handleMoveEpisode(-1)}
              className="shrink-0 rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              - 前の話
            </button>
            <span className="min-w-10 text-center text-sm font-medium text-zinc-900 dark:text-zinc-100">
              第{episodeNumber}話
            </span>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleMoveEpisode(1)}
              className="shrink-0 rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              + 次の話
            </button>
          </div>
        </div>

        <div className="min-w-0">
          <label
            htmlFor="episode-title"
            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            エピソードタイトル
          </label>
          <textarea
            ref={titleTextareaRef}
            id="episode-title"
            name="title"
            rows={1}
            required
            value={title}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
              }
            }}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/\r?\n/g, "");
              handleTitleChange(cleaned);
            }}
            style={{
              overflowWrap: "anywhere",
              wordBreak: "break-all",
              whiteSpace: "pre-wrap",
            }}
            placeholder="例：雨の日の待ち合わせ"
            className="mt-1 w-full max-w-full min-w-0 resize-none overflow-hidden rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm leading-relaxed text-zinc-900 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="episode-content"
          className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
        >
          本文
        </label>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handlePresetChange("standard")}
              className={presetButtonClassName("standard")}
            >
              標準
            </button>
            <button
              type="button"
              onClick={() => handlePresetChange("night")}
              className={presetButtonClassName("night")}
            >
              夜間
            </button>
            <button
              type="button"
              onClick={() => handlePresetChange("manuscript")}
              className={presetButtonClassName("manuscript")}
            >
              原稿風
            </button>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleFontSizeChange(SMALL)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${settings.fontSize === SMALL
                ? "bg-indigo-600 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                }`}
            >
              小
            </button>
            <button
              type="button"
              onClick={() => handleFontSizeChange(MIDDLE)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${settings.fontSize === MIDDLE
                ? "bg-indigo-600 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                }`}
            >
              中
            </button>
            <button
              type="button"
              onClick={() => handleFontSizeChange(BIG)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${settings.fontSize === BIG
                ? "bg-indigo-600 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                }`}
            >
              大
            </button>
          </div>
        </div>
      </div>
      <textarea
        id="episode-content"
        name="content"
        rows={14}
        value={content}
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
          backgroundPosition: "0 12px",
        }}
        onChange={(e) => handleContentChange(e.target.value)}
        placeholder="ここに本文を入力してください。「」で囲むとセリフ比率の集計対象になります。"
        className="mt-1 w-full resize-y rounded-lg border border-zinc-300 bg-white p-3 leading-relaxed text-zinc-900 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
      />

      {errorMessage && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">
          {errorMessage}
        </p>
      )}

      {successMessage && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
          {successMessage}
        </p>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <button
          type="submit"
          disabled={isSaving}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? "保存中..." : "エピソードを保存"}
        </button>
      </div>
    </form>
  );
}