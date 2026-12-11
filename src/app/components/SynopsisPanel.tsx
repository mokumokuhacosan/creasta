"use client";

import { useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { updateNovelSynopsis } from "@/app/actions/novel";
import { usePreviewMaxLength, formatPreviewText } from "@/lib/preview";

type SynopsisPanelProps = {
  novelId: string;
  initialSynopsis?: string | null;
  defaultOpen?: boolean;
};

export function SynopsisPanel({
  novelId,
  initialSynopsis,
  defaultOpen = false,
}: SynopsisPanelProps) {
  const router = useRouter();
  const [synopsisDraft, setSynopsisDraft] = useState<string>(
    initialSynopsis ?? ""
  );
  const [savedSynopsis, setSavedSynopsis] = useState<string>(
    initialSynopsis ?? ""
  );
  const [isOpen, setIsOpen] = useState<boolean>(defaultOpen);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [message, setMessage] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);

  const hasUnsavedChanges = synopsisDraft !== savedSynopsis;
  const isEmpty = !synopsisDraft.trim();
  const previewMaxLength = usePreviewMaxLength();
  const previewText = formatPreviewText(
    synopsisDraft,
    previewMaxLength,
    "（あらすじ・構想メモは未入力です）"
  );

  const handleSave = async () => {
    setError(undefined);
    setMessage(undefined);
    setIsSaving(true);

    try {
      const res = await updateNovelSynopsis({
        id: novelId,
        synopsis: synopsisDraft,
      });

      if (res.error) {
        setError(res.error);
        return;
      }

      const nextSaved = res.synopsis ?? "";
      setSavedSynopsis(nextSaved);
      setSynopsisDraft(nextSaved);
      setMessage("あらすじ・構想メモを保存しました。");
      router.refresh();
    } catch {
      setError("あらすじの保存中にエラーが発生しました。");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLElement>) => {
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleSectionClick = (e: MouseEvent<HTMLElement>) => {
    const startPos = pointerDownPosRef.current;
    pointerDownPosRef.current = null;

    if (startPos) {
      const dx = Math.abs(e.clientX - startPos.x);
      const dy = Math.abs(e.clientY - startPos.y);
      if (dx > 6 || dy > 6) {
        return;
      }
    }

    const target = e.target as HTMLElement | null;
    if (!target) return;

    // 閉じているときはカード内のどこを押しても開く
    if (!isOpen) {
      setIsOpen(true);
      return;
    }

    // 開いているときは、テキストボックスやボタン・リンクなどの操作要素内では閉じない
    if (target.closest("textarea, button, input, select, a, label")) {
      return;
    }

    setIsOpen(false);
  };

  return (
    <section
      aria-label="作品あらすじ・構想メモ"
      onPointerDown={handlePointerDown}
      onClick={handleSectionClick}
      className="w-full max-w-full min-w-0 cursor-pointer overflow-hidden rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-colors dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen((prev) => !prev);
          }}
          className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden text-left"
        >
          <span
            aria-hidden="true"
            className={`inline-block shrink-0 text-xs text-zinc-500 transition-transform ${
              isOpen ? "rotate-90" : ""
            }`}
          >
            ▶
          </span>
          <span className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            あらすじ・構想メモ
          </span>
          {hasUnsavedChanges && (
            <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              未保存
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen((prev) => !prev);
          }}
          className="shrink-0 text-xs text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
        >
          {isOpen ? "閉じる" : "開く"}
        </button>
      </div>

      {!isOpen && (
        <p
          className={`mt-2 min-w-0 break-words pl-5 text-xs leading-relaxed ${
            isEmpty
              ? "italic text-zinc-400 dark:text-zinc-500"
              : "text-zinc-700 dark:text-zinc-300"
          }`}
        >
          {previewText}
        </p>
      )}

      {isOpen && (
        <div className="mt-3 w-full max-w-full min-w-0 space-y-3 pl-5 ">
          <textarea
            rows={4}
            value={synopsisDraft}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => {
              setMessage(undefined);
              setError(undefined);
              setSynopsisDraft(e.target.value);
            }}
            placeholder="物語のテーマや導入、プロット・伏線アイデアなどをメモできます"
            className="block w-full max-w-full min-w-0 cursor-text resize-y rounded-lg border border-zinc-300 bg-white p-3 text-sm leading-relaxed text-zinc-900 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 break-all [overflow-wrap:anywhere]"
          />

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">
              {error}
            </p>
          )}

          {message && (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              {message}
            </p>
          )}

          {/* ボタンがある行：行全体をタップしても閉じないように stopPropagation */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex cursor-default items-center justify-end gap-2"
          >
            {hasUnsavedChanges && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setError(undefined);
                  setMessage(undefined);
                  setSynopsisDraft(savedSynopsis);
                }}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                元に戻す
              </button>
            )}

            <button
              type="button"
              disabled={!hasUnsavedChanges || isSaving}
              onClick={handleSave}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isSaving ? "保存中..." : "あらすじを保存"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}