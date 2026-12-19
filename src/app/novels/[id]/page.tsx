import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { NovelWorkspace } from "@/app/components/NovelWorkspace";
import { Suspense } from "react";
import { requireUserId } from "@/lib/auth";

type NovelPageProps = {
  params: Promise<{ id: string }>;
};

async function NovelContent({ params }: NovelPageProps) {
  const { id } = await params;
  const userId = await requireUserId();

  const novel = await prisma.novel.findFirst({
    where: { id, ownerId: userId },
    include: {
      episodes: {
        orderBy: { episodeNumber: "asc" },
      },
    },
  });

  if (!novel) {
    notFound();
  }

  return (
    <>
      <div className="flex items-center justify-end border-b border-zinc-200 pb-4 dark:border-zinc-800">
        <div className="rounded-lg bg-zinc-100 px-3.5 py-2 text-right text-xs dark:bg-zinc-800">
          <div className="text-zinc-500 dark:text-zinc-400">目標文字数</div>
          <div className="mt-0.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {novel.targetWordCount.toLocaleString()}字
          </div>
        </div>
      </div>

      <NovelWorkspace
        novelId={novel.id}
        novelTitle={novel.title}
        novelSynopsis={novel.synopsis}
        episodes={novel.episodes}
      />
    </>
  );
}

export default function NovelPage({ params }: NovelPageProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-8">
      <Suspense
        fallback={
          <div className="py-12 text-sm text-zinc-500 dark:text-zinc-400">
            作品データを読み込んでいます...
          </div>
        }
      >
        <NovelContent params={params} />
      </Suspense>
    </main>
  );
}