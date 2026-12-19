import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SandaiReader } from "../../components/SandaiReader";
import { SandaiDeleteButton } from "../../components/SandaiDeleteButton";
import { requireUserId } from "@/lib/auth";

async function SandaiDetail({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const userId = await requireUserId();
    const entry = await prisma.sandaiEntry.findFirst({
        where: { id, ownerId: userId },
    });
    if (!entry) notFound();

    return (
        <div className="space-y-6">
            <SandaiReader
                topics={entry.topics}
                durationMinutes={entry.durationMinutes}
                wordCount={entry.wordCount}
                createdAtLabel={entry.createdAt.toLocaleString("ja-JP")}
                content={entry.content}
            />
            <SandaiDeleteButton id={entry.id} redirectTo="/sandai" />
        </div>
    );
}

export default function SandaiDetailPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {

    return (
        <main className="mx-auto w-full max-w-4xl px-6 py-10">
            <div className="mb-8 flex items-center justify-between gap-4">
                <Link
                    href="/sandai"
                    className="text-sm text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                >
                    ← 三題話タイマーへ戻る
                </Link>
                <Link
                    href="/"
                    className="text-sm text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                >
                    ホーム
                </Link>
            </div>
            <Suspense
                fallback={
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                        記録を読み込んでいます...
                    </p>
                }
            >
                <SandaiDetail params={params} />
            </Suspense>
        </main>
    );
}