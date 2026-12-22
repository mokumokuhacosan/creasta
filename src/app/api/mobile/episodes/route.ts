import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { saveEpisodeForOwner } from "@/server/episodes";

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: "ログインが必要です。" },
      { status: 401 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "入力の形式が正しくありません。" },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "入力の形式が正しくありません。" },
      { status: 400 }
    );
  }

  const input = body as Record<string, unknown>;

  if (
    typeof input.novelId !== "string" ||
    typeof input.episodeNumber !== "number" ||
    typeof input.title !== "string" ||
    typeof input.content !== "string" ||
    (input.id !== undefined && typeof input.id !== "string") ||
    (input.confirmOverwrite !== undefined &&
      typeof input.confirmOverwrite !== "boolean")
  ) {
    return NextResponse.json(
      { error: "入力の形式が正しくありません。" },
      { status: 400 }
    );
  }

  try {
    const result = await saveEpisodeForOwner(userId, {
      id: input.id as string | undefined,
      novelId: input.novelId,
      episodeNumber: input.episodeNumber,
      title: input.title,
      content: input.content,
      confirmOverwrite: input.confirmOverwrite as boolean | undefined,
    });

    if (result.requiresOverwriteConfirm) {
      return NextResponse.json(result, { status: 409 });
    }

    if (result.error) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("mobile episode save error:", err);
    return NextResponse.json(
      { error: "話の保存中にエラーが発生しました。" },
      { status: 500 }
    );
  }
}