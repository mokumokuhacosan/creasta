import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { listNovelsByOwner } from "@/server/novels";

export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: "ログインが必要です。" },
      { status: 401 }
    );
  }

  try {
    const novels = await listNovelsByOwner(userId);

    return NextResponse.json({
      novels: novels.map((novel) => ({
        id: novel.id,
        title: novel.title,
        synopsis: novel.synopsis,
        targetWordCount: novel.targetWordCount,
        episodeCount: novel._count.episodes,
        createdAt: novel.createdAt.toISOString(),
        updatedAt: novel.updatedAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("mobile novel list error:", err);
    return NextResponse.json(
      { error: "作品一覧の取得中にエラーが発生しました。" },
      { status: 500 }
    );
  }
}