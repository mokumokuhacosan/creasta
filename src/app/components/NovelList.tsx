"use client";

import { startTransition, useEffect, useState } from "react";
import Link from "next/link";
import { deleteNovel } from "@/app/actions/novel";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { SynopsisPanel } from "@/app/components/SynopsisPanel";
import { usePreviewMaxLength, formatPreviewText } from "@/lib/preview";
import { LocalCopyButton } from "./LocalCopyButton";

export type NovelListItem = {
  id: string;
  title: string;
  synopsis: string | null;
  targetWordCount: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  _count: {
    episodes: number;
  };
};

function NovelCard({
  novel,
  previewMaxLength,
}: {
  novel: NovelListItem;
  previewMaxLength: number;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | undefined>(undefined);

  const previewSynopsis = formatPreviewText(novel.synopsis, previewMaxLength);

  useEffect(() => {
    setDeleteError(undefined);
  }, [isExpanded]);

  const formatDate = (value: Date | string) =>
    new Date(value).toLocaleString("ja-JP", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

  const handleConfirmDelete = () => {
    setDeleteError(undefined);
    setIsDeleting(true);

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.set("id", novel.id);
        const result = await deleteNovel(
          { error: undefined, success: false },
          formData
        );
        if (result?.error) {
          setDeleteError(result.error);
          return;
        }
        setIsDeleteModalOpen(false);
        setIsExpanded(false);
      } catch {
        setDeleteError("作品の削除中にエラーが発生しました。");
      } finally {
        setIsDeleting(false);
      }
    });
  };

  return (
    <li className="w-full max-w-full min-w-0 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition-colors dark:border-zinc-800 dark:bg-zinc-900">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsExpanded((prev) => !prev);
          }
        }}
        className="w-full max-w-full min-w-0 cursor-pointer p-4 select-none hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
      >
        <div className="flex min-w-0 items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className={`inline-block shrink-0 text-xs text-zinc-500 transition-transform ${isExpanded ? "rotate-90" : ""
                }`}
            >
              ▶
            </span>
            <h3 className="min-w-0 truncate font-semibold text-zinc-900 dark:text-zinc-100">
              {novel.title}
            </h3>
          </div>

          <span className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {novel._count.episodes}話
          </span>
        </div>

        {!isExpanded && previewSynopsis && (
          <p className="mt-2 min-w-0 break-words pl-5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            {previewSynopsis}
          </p>
        )}

        <div className="mt-3 flex min-w-0 items-center justify-between gap-2 pl-5 text-xs text-zinc-500 dark:text-zinc-400">
          <span>目標: {novel.targetWordCount.toLocaleString()}字</span>
          <span className="shrink-0">
            {isExpanded ? "クリックで閉じる" : "クリックで詳細を表示"}
          </span>
        </div>
      </div>

      {isExpanded && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-full min-w-0 overflow-hidden border-t border-zinc-200 bg-zinc-50/60 px-4 py-4 dark:border-zinc-800 dark:bg-zinc-950/40"
        >
          <div className="w-full max-w-full min-w-0 space-y-3 text-sm">
            <div className="w-full max-w-full min-w-0 overflow-hidden">
              <SynopsisPanel
                novelId={novel.id}
                initialSynopsis={novel.synopsis}
              />
            </div>

            <dl className="grid min-w-0 grid-cols-2 gap-3 pt-1 text-xs text-zinc-600 dark:text-zinc-400">
              <div className="min-w-0">
                <dt className="text-zinc-500 dark:text-zinc-500">目標文字数</dt>
                <dd className="mt-0.5 truncate font-medium text-zinc-800 dark:text-zinc-200">
                  {novel.targetWordCount.toLocaleString()}字
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-zinc-500 dark:text-zinc-500">登録話数</dt>
                <dd className="mt-0.5 truncate font-medium text-zinc-800 dark:text-zinc-200">
                  {novel._count.episodes}話
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-zinc-500 dark:text-zinc-500">作成日時</dt>
                <dd className="mt-0.5 truncate text-zinc-800 dark:text-zinc-200">
                  {formatDate(novel.createdAt)}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-zinc-500 dark:text-zinc-500">更新日時</dt>
                <dd className="mt-0.5 truncate text-zinc-800 dark:text-zinc-200">
                  {formatDate(novel.updatedAt)}
                </dd>
              </div>
            </dl>
          </div>
          <div className="mt-4">
            <LocalCopyButton novelId={novel.id} />
          </div>
          <div className="mt-4 flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80 pt-3 dark:border-zinc-800">
            <Link
              href={`/novels/${novel.id}`}
              className="inline-flex items-center rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
            >
              執筆画面を開く →
            </Link>

            <button
              type="button"
              disabled={isDeleting}
              onClick={() => {
                setDeleteError(undefined);
                setIsDeleteModalOpen(true);
              }}
              className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:bg-zinc-900 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              作品を削除
            </button>
          </div>
        </div>
      )}

      <DeleteConfirmModal
        open={isDeleteModalOpen}
        title="作品を削除しますか？"
        description={`「${novel.title}」と紐づくエピソードを削除します。この操作は取り消せません。`}
        checkboxLabel="この作品とエピソードを削除する"
        confirmLabel="作品を削除する"
        isLoading={isDeleting}
        errorMessage={deleteError}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </li>
  );
}

export function NovelList({ novels }: { novels: NovelListItem[] }) {
  const previewMaxLength = usePreviewMaxLength();

  if (novels.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        まだ作品が登録されていません。左のフォームから最初の作品を作成してみましょう。
      </div>
    );
  }

  return (
    <ul className="w-full max-w-full min-w-0 space-y-3">
      {novels.map((novel) => (
        <NovelCard
          key={novel.id}
          novel={novel}
          previewMaxLength={previewMaxLength}
        />
      ))}
    </ul>
  );
}