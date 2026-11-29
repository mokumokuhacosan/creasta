"use client";

import { useActionState, useEffect, useRef } from "react";
import { createNovel, type CreateNovelState } from "@/app/actions/novel";

const initialState: CreateNovelState = {
  error: undefined,
  success: false,
};

export function NovelCreateForm() {
  const [state, formAction, isPending] = useActionState(
    createNovel,
    initialState
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state.success]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="w-full rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        新規作品を作成
      </h2>

      <div className="space-y-4">
        <div>
          <label
            htmlFor="title"
            className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            作品タイトル <span className="text-red-500">*</span>
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            maxLength={120}
            placeholder="例：星屑のアーカイブ"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <div>
          <label
            htmlFor="synopsis"
            className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            あらすじ・構想メモ（任意）
          </label>
          <textarea
            id="synopsis"
            name="synopsis"
            rows={3}
            placeholder="物語のテーマや導入、伏線のアイデアなどをメモできます"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <div>
          <label
            htmlFor="targetWordCount"
            className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            目標文字数 <span className="text-red-500">*</span>
          </label>
          <input
            id="targetWordCount"
            name="targetWordCount"
            type="number"
            required
            min={1000}
            max={5000000}
            step={1000}
            defaultValue={50000}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>
      </div>

      <div className="min-h-10">
        {state.error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
            {state.error}
          </p>
        )}

        {state.success && !state.error && (
          <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
            作品を登録しました。
          </p>
        )}
      </div>

      <div className="mt-2 flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {isPending ? "保存中..." : "作品を登録する"}
        </button>
      </div>
    </form>
  );
}