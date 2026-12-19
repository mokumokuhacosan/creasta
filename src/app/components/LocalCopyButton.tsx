"use client";

import { useEffect, useState } from "react";
import { getNovelSnapshot } from "@/app/actions/novel";
import {
    getLocalNovelSnapshot,
    saveLocalNovelSnapshot,
    type LocalNovelSnapshot,
} from "@/lib/localNovel";

export function LocalCopyButton({ novelId }: { novelId: string }) {
    const [localCopy, setLocalCopy] = useState<LocalNovelSnapshot | null>(null);
    const [message, setMessage] = useState("");
    const [isCopying, setIsCopying] = useState(false);

    useEffect(() => {
        let cancelled = false;

        getLocalNovelSnapshot(novelId)
            .then((snapshot) => {
                if (!cancelled) {
                    setLocalCopy(snapshot);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setMessage("ローカルコピーの確認に失敗しました。");
                }
            });

        return () => {
            cancelled = true;
        };
    }, [novelId]);

    const handleCopy = async () => {
        setMessage("");
        setIsCopying(true);

        try {
            const snapshot = await getNovelSnapshot(novelId);

            if (!snapshot) {
                setMessage("コピー元の作品が見つかりませんでした。");
                return;
            }

            const result = await saveLocalNovelSnapshot(snapshot);

            if (result === "already-exists") {
                const existing = await getLocalNovelSnapshot(novelId);
                setLocalCopy(existing);
                setMessage("すでにローカルコピーがあります。上書きしていません。");
                return;
            }

            setLocalCopy(snapshot);
            setMessage("ローカルへコピーしました。");
        } catch {
            setMessage("ローカルコピーに失敗しました。");
        } finally {
            setIsCopying(false);
        }
    };
    return (
        <div className="min-w-0 space-y-2">
            <button
                type="button"
                disabled={isCopying}
                onClick={handleCopy}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
                {isCopying ? "コピー中..." : "ローカルへコピー"}
            </button>

            {localCopy && (
                <p className="min-w-0 break-words text-xs text-zinc-600 dark:text-zinc-400">
                    ローカルコピー: {localCopy.title}（{localCopy.episodes.length}話、
                    更新 {new Date(localCopy.updatedAt).toLocaleString("ja-JP")}）
                </p>
            )}

            {message && (
                <p className="min-w-0 break-words text-xs text-zinc-600 dark:text-zinc-400">
                    {message}
                </p>
            )}
        </div>
    );
}

