import { prisma } from "@/lib/prisma";
import { NovelCreateForm } from "./components/NovelCreateForm";
import { NovelList } from "./components/NovelList";
import { ThemeSetting } from "./components/ThemeSetting";

export const instant = false;

export default async function HomePage() {
  const novels = await prisma.novel.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      _count: {
        select: { episodes: true },
      },
    },
  });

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
        <div className="flex flex-col items-end gap-2">
          <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            登録作品数: {novels.length}件
          </div>
          <ThemeSetting />
        </div>
      </header>

      <div className="grid gap-8 md:grid-cols-[360px_minmax(0,1fr)] md:items-start">
        <section aria-label="作品新規作成" className="min-w-0">
          <NovelCreateForm />
        </section>

        <section aria-label="登録済み作品一覧" className="min-w-0 space-y-4">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            作品一覧
          </h2>
          <NovelList novels={novels} />
        </section>
      </div>
    </main>
  );
}