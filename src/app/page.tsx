import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { NovelCreateForm } from "./components/NovelCreateForm";
import { NovelList } from "./components/NovelList";
import { ThemeSetting } from "./components/ThemeSetting";
import { requireUserId } from "@/lib/auth";

async function NovelCount() {
  const userId = await requireUserId();
  const count = await prisma.novel.count({
    where: { ownerId: userId },
  });

  return <>登録作品数: {count}件</>;
}

async function NovelListSection() {
  const userId = await requireUserId();
  const novels = await prisma.novel.findMany({
    where: { ownerId: userId },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: {
        select: { episodes: true },
      },
    },
  });

  return <NovelList novels={novels} />;
}

function NovelListSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="animate-pulse rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="h-4 w-1/3 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="mt-3 h-3 w-2/3 rounded bg-zinc-100 dark:bg-zinc-800/70" />
          <div className="mt-2 h-3 w-1/2 rounded bg-zinc-100 dark:bg-zinc-800/70" />
        </div>
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10">
      <header className="mb-8 flex flex-wrap items-baseline justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Creasta
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            小説執筆・構想支援ワークスペース
          </p>
        </div>
        <div className="flex w-full flex-col items-end gap-2 sm:w-auto">
          <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            <Suspense fallback={<>登録作品数: …</>}>
              <NovelCount />
            </Suspense>
          </div>
          <div className="flex w-full items-center justify-between gap-4">
            <ThemeSetting />
            <Link
              href="/sandai"
              className="text-sm text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              三題話
            </Link>
          </div>
        </div>
      </header>

      <div className="grid gap-8 md:grid-cols-[360px_minmax(0,1fr)] md:items-start">
        <section aria-label="作品新規作成" className="min-w-0 space-y-4">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            新規作品を作成
          </h2>
          <NovelCreateForm />
        </section>

        <section aria-label="登録済み作品一覧" className="min-w-0 space-y-4">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            作品一覧
          </h2>
          <Suspense fallback={<NovelListSkeleton />}>
            <NovelListSection />
          </Suspense>
        </section>
      </div>
    </main>
  );
}