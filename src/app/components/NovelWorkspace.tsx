"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deleteEpisode, saveEpisode } from "@/app/actions/episode";
import { updateNovelSynopsis } from "@/app/actions/novel";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { EpisodeEditor, type EpisodeEditorInitialData } from "./EpisodeEditor";
import { SynopsisPanel } from "@/app/components/SynopsisPanel";

export type EpisodeSummary = {
  id: string;
  episodeNumber: number;
  title: string;
  content: string;
  wordCount: number;
  dialogueRatio: number;
};

type NovelWorkspaceProps = {
  novelId: string;
  novelTitle: string;
  novelSynopsis?: string | null;
  episodes: EpisodeSummary[];
};

type DraftValues = {
  episodeNumber: number;
  title: string;
  content: string;
};



export function NovelWorkspace({
  novelId,
  novelTitle,
  episodes,
  novelSynopsis,
}: NovelWorkspaceProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const topBackLinkRef = useRef<HTMLAnchorElement | null>(null);
  const [isTopBackVisible, setIsTopBackVisible] = useState(true);

  useEffect(() => {
    const el = topBackLinkRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsTopBackVisible(entry.isIntersecting);
      },
      { threshold: 0 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const nextEpisodeNumber =
    episodes.length > 0
      ? Math.max(...episodes.map((ep) => ep.episodeNumber)) + 1
      : 1;

  const [selectedEpisode, setSelectedEpisode] =
    useState<EpisodeEditorInitialData>({
      episodeNumber: nextEpisodeNumber,
      title: "",
      content: "",
    });
  const [draft, setDraft] = useState<DraftValues>({
    episodeNumber: nextEpisodeNumber,
    title: "",
    content: "",
  });
  const [editorKey, setEditorKey] = useState<string>("new-1");
  const [errorMessage, setErrorMessage] = useState<string | undefined>(
    undefined
  );
  const [successMessage, setSuccessMessage] = useState<string | undefined>(
    undefined
  );
  const [pendingOverwrite, setPendingOverwrite] = useState<{
    data: DraftValues;
    nextEpisodeNumber?: number;
  } | null>(null);
  const [overwriteError, setOverwriteError] = useState<string | undefined>(
    undefined
  );
  const [targetToDelete, setTargetToDelete] = useState<EpisodeSummary | null>(
    null
  );
  const [deleteError, setDeleteError] = useState<string | undefined>(undefined);

  const handleSelectEpisode = (ep: EpisodeSummary) => {
    setErrorMessage(undefined);
    setSuccessMessage(undefined);
    setPendingOverwrite(null);
    const nextData = {
      id: ep.id,
      episodeNumber: ep.episodeNumber,
      title: ep.title,
      content: ep.content,
    };
    setSelectedEpisode(nextData);
    setDraft({
      episodeNumber: ep.episodeNumber,
      title: ep.title,
      content: ep.content,
    });
    setEditorKey(`edit-${ep.id}`);
  };

  const handleNewEpisode = () => {
    setErrorMessage(undefined);
    setSuccessMessage(undefined);
    setPendingOverwrite(null);
    setSelectedEpisode({
      episodeNumber: nextEpisodeNumber,
      title: "",
      content: "",
    });
    setDraft({
      episodeNumber: nextEpisodeNumber,
      title: "",
      content: "",
    });
    setEditorKey(`new-${nextEpisodeNumber}-${Date.now()}`);
  };
  const moveToEpisode = (episodeNumber: number) => {
    const existing = episodes.find(
      (ep) => ep.episodeNumber === episodeNumber
    );

    if (existing) {
      handleSelectEpisode(existing);
      return;
    }

    setErrorMessage(undefined);
    setSuccessMessage(undefined);
    setPendingOverwrite(null);
    setSelectedEpisode({
      episodeNumber,
      title: "",
      content: "",
    });
    setDraft({
      episodeNumber,
      title: "",
      content: "",
    });
    setEditorKey(`new-${episodeNumber}-${Date.now()}`);
  };

  const executeSave = (
    data: DraftValues,
    confirmOverwrite: boolean,
    nextEpisodeNumber?: number
  ) => {
    setErrorMessage(undefined);
    setSuccessMessage(undefined);
    setOverwriteError(undefined);

    startTransition(async () => {
      const result = await saveEpisode({
        id: selectedEpisode.id,
        novelId,
        episodeNumber: data.episodeNumber,
        title: data.title,
        content: data.content,
        confirmOverwrite,
      });

      if (result.requiresOverwriteConfirm) {
        setPendingOverwrite({ data, nextEpisodeNumber });
        return;
      }

      if (result.error) {
        if (confirmOverwrite) {
          setOverwriteError(result.error);
        } else {
          setErrorMessage(result.error);
        }
        return;
      }

      setPendingOverwrite(null);
      setSuccessMessage(
        confirmOverwrite
          ? "既存エピソードを上書き保存しました。"
          : "エピソードを保存しました。"
      );
      router.refresh();

      if (nextEpisodeNumber !== undefined) {
        moveToEpisode(nextEpisodeNumber);
      }
    });
  };

  const handleSave = (data: DraftValues) => {
    setDraft(data);
    executeSave(data, false);
  };
  const handleMoveEpisode = (delta: number, data: DraftValues) => {
    const nextEpisodeNumber = data.episodeNumber + delta;
    if (nextEpisodeNumber < 1) return;

    setDraft(data);

    if (data.title.trim() === "" && data.content.trim() === "") {
      moveToEpisode(nextEpisodeNumber);
      return;
    }

    executeSave(data, false, nextEpisodeNumber);
  };
  const handleConfirmOverwrite = () => {
    if (!pendingOverwrite) return;
    executeSave(
      pendingOverwrite.data,
      true,
      pendingOverwrite.nextEpisodeNumber
    );
  };

  const handleConfirmDeleteEpisode = () => {
    if (!targetToDelete) return;
    const episodeId = targetToDelete.id;
    setDeleteError(undefined);

    startTransition(async () => {
      const result = await deleteEpisode({ episodeId, novelId });
      if (result.error) {
        setDeleteError(result.error);
        return;
      }

      if (selectedEpisode.id === episodeId) {
        handleNewEpisode();
      }
      setTargetToDelete(null);
      setSuccessMessage("エピソードを削除しました。");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          ref={topBackLinkRef}
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          ← 作品一覧に戻る
        </Link>
      </div>

      <div className="min-w-0 flex-1 space-y-4">
        <SynopsisPanel
          novelId={novelId}
          initialSynopsis={novelSynopsis}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">

        <aside className="flex min-w-0 flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              エピソード一覧（{episodes.length}話）
            </h3>
            <button
              type="button"
              onClick={handleNewEpisode}
              className="shrink-0 rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              + 新規話数
            </button>
          </div>

          {episodes.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
              まだエピソードがありません。
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {episodes.map((ep) => {
                const isSelected =
                  selectedEpisode.id === ep.id ||
                  (!selectedEpisode.id &&
                    selectedEpisode.episodeNumber === ep.episodeNumber);

                return (
                  <li key={ep.id} className="min-w-0">
                    <div
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition ${isSelected
                        ? "border-indigo-500 bg-indigo-50/60 dark:border-indigo-400 dark:bg-indigo-950/40"
                        : "border-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
                        }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectEpisode(ep)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                          <span>第{ep.episodeNumber}話</span>
                          <span className="shrink-0">
                            {ep.wordCount.toLocaleString()}字
                          </span>
                        </div>
                        <div
                          title={ep.title}
                          className="mt-0.5 truncate text-sm font-medium text-zinc-900 dark:text-zinc-100"
                        >
                          {ep.title || "（無題）"}
                        </div>
                        <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                          セリフ比率: {ep.dialogueRatio.toFixed(1)}%
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          setDeleteError(undefined);
                          setTargetToDelete(ep);
                        }}
                        className="shrink-0 rounded-md border border-red-200 bg-white px-2 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:bg-zinc-900 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        削除
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <div className="min-w-0 space-y-4">
          <div className="w-full max-w-full min-w-0 overflow-hidden rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2
              style={{
                overflowWrap: "anywhere",
                wordBreak: "break-all",
                whiteSpace: "normal",
              }}
              className="min-w-0 w-full max-w-full text-base font-semibold text-zinc-900 dark:text-zinc-100"
            >
              {novelTitle}
            </h2>
          </div>

          <EpisodeEditor
            key={editorKey}
            novelTitle={novelTitle}
            initialData={selectedEpisode}
            isSaving={isPending}
            errorMessage={errorMessage}
            successMessage={successMessage}
            onSave={handleSave}
            onMoveEpisode={handleMoveEpisode}
            onChangeDraft={setDraft}
          />
        </div>
      </div>

      {!isTopBackVisible && (
        <div className="flex items-center border-t border-zinc-200 pt-4 text-xs dark:border-zinc-800">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            ← 作品一覧に戻る
          </Link>
        </div>
      )}

      <DeleteConfirmModal
        open={pendingOverwrite !== null}
        title="既存エピソードを上書きしますか？"
        description={
          pendingOverwrite
            ? `第${pendingOverwrite.data.episodeNumber}話はすでに登録されています。上書きすると元の本文とタイトルは置き換えられます。`
            : ""
        }
        checkboxLabel="内容が上書きされることを確認しました"
        confirmLabel="上書き保存する"
        isLoading={isPending}
        errorMessage={overwriteError}
        onClose={() => setPendingOverwrite(null)}
        onConfirm={handleConfirmOverwrite}
      />

      <DeleteConfirmModal
        open={targetToDelete !== null}
        title="エピソードを削除しますか？"
        description={
          targetToDelete
            ? `第${targetToDelete.episodeNumber}話「${targetToDelete.title || "（無題）"}」を削除します。この操作は取り消せません。`
            : ""
        }
        checkboxLabel="このエピソードを削除しますか？"
        confirmLabel="エピソードを削除する"
        isLoading={isPending}
        errorMessage={deleteError}
        onClose={() => setTargetToDelete(null)}
        onConfirm={handleConfirmDeleteEpisode}
      />
    </div>
  );
}