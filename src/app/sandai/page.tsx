import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { SandaiTimer } from "../components/SandaiTimer";
import { SandaiDeleteButton } from "../components/SandaiDeleteButton";
import { requireUserId } from "@/lib/auth";

async function SandaiHistory() {
    const userId = await requireUserId();
    const entries = await prisma.sandaiEntry.findMany({
        where: { ownerId: userId },
        orderBy: { createdAt: "desc" },
        take: 20,
    });

    if (entries.length === 0) {
        return (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
                まだ記録がないよ。最初の一本を書いてみよう。
            </p>
        );
    }

    return (
        <ul className="space-y-3">
            {entries.map((entry) => (
                <li
                    key={entry.id}
                    className="rounded-md border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-medium">{entry.topics.join("・")}</span>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                            {entry.createdAt.toLocaleString("ja-JP")} / {entry.durationMinutes}分 / {entry.wordCount}字
                        </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-4">
                        <Link
                            href={`/sandai/${entry.id}`}
                            className="text-sm text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                        >
                            全文を読む
                        </Link>
                        <SandaiDeleteButton id={entry.id} />
                    </div>
                </li>
            ))}
        </ul>
    );
}

export default function SandaiPage() {
    return (
        <main className="mx-auto w-full max-w-4xl px-6 py-10">
            <header className="mb-8 flex flex-wrap items-baseline justify-between gap-2">
                <h1 className="text-2xl font-semibold">三題話タイマー</h1>
                <Link
                    href="/"
                    className="text-sm text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                >
                    ホームへ戻る
                </Link>
            </header>

            <SandaiTimer />

            <section className="mt-12 space-y-4">
                <h2 className="text-lg font-semibold">過去の記録</h2>
                <Suspense
                    fallback={
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">
                            記録を読み込んでいます...
                        </p>
                    }
                >
                    <SandaiHistory />
                </Suspense>
            </section>
        </main>
    );
}