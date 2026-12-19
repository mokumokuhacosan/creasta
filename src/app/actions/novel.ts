"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { LocalNovelSnapshot } from "@/lib/localNovel";

export type CreateNovelState = {
  error?: string;
  success?: boolean;
};

export type DeleteNovelState = {
  error?: string;
  success?: boolean;
};

export type UpdateNovelSynopsisInput = {
  id: string;
  synopsis: string;
};

export type UpdateNovelSynopsisResult = {
  error?: string;
  synopsis?: string | null;
};

export async function deleteNovel(
  _prevState: DeleteNovelState,
  formData: FormData
): Promise<DeleteNovelState> {
  const rawId = formData.get("id");
  const id = typeof rawId === "string" ? rawId.trim() : "";

  if (!id) {
    return { error: "削除対象の作品IDが見つかりません。" };
  }

  try {
    await prisma.novel.delete({
      where: { id },
    });

    revalidatePath("/");
    return { error: undefined, success: true };
  } catch (err) {
    console.error("Failed to delete novel:", err);
    return {
      error: "作品の削除中にエラーが発生しました。時間をおいて再度お試しください。",
    };
  }
}

export async function createNovel(
  _prevState: CreateNovelState,
  formData: FormData
): Promise<CreateNovelState> {
  const rawTitle = formData.get("title");
  const rawSynopsis = formData.get("synopsis");
  const rawTargetWordCount = formData.get("targetWordCount");

  const title = typeof rawTitle === "string" ? rawTitle.trim() : "";
  const synopsis = typeof rawSynopsis === "string" ? rawSynopsis.trim() : "";
  const targetStr =
    typeof rawTargetWordCount === "string" ? rawTargetWordCount.trim() : "";

  if (!title) {
    return { error: "作品タイトルを入力してください。" };
  }

  if (title.length > 120) {
    return { error: "作品タイトルは120文字以内で入力してください。" };
  }

  if (!targetStr) {
    return { error: "目標文字数を入力してください。" };
  }

  const parsedTarget = Number(targetStr);

  if (
    !Number.isInteger(parsedTarget) ||
    parsedTarget < 1000 ||
    parsedTarget > 5000000
  ) {
    return {
      error: "目標文字数は1,000〜5,000,000の整数で指定してください。",
    };
  }

  try {
    await prisma.novel.create({
      data: {
        title,
        synopsis: synopsis.length > 0 ? synopsis : null,
        targetWordCount: parsedTarget,
      },
    });

    revalidatePath("/");
    return { error: undefined, success: true };
  } catch (err) {
    console.error("Failed to create novel:", err);
    return {
      error: "作品の保存中にエラーが発生しました。時間をおいて再度お試しください。",
    };
  }
}

export async function updateNovelSynopsis(
  input: UpdateNovelSynopsisInput
): Promise<UpdateNovelSynopsisResult> {
  const id = input.id.trim();
  const synopsis = input.synopsis.trim();

  if (!id) {
    return { error: "更新対象の作品IDが見つかりません。" };
  }

  try {
    const updated = await prisma.novel.update({
      where: { id },
      data: {
        synopsis: synopsis.length > 0 ? synopsis : null,
      },
      select: { synopsis: true },
    });

    revalidatePath(`/novels/${id}`);
    revalidatePath("/");

    return { synopsis: updated.synopsis };
  } catch (err) {
    console.error("Failed to update novel synopsis:", err);
    return {
      error: "あらすじの保存中にエラーが発生しました。時間をおいて再度お試しください。",
    };
  }
}

export async function getNovelSnapshot(
  id: string
): Promise<LocalNovelSnapshot | null> {
  const novel = await prisma.novel.findUnique({
    where: { id },
    include: {
      episodes: {
        orderBy: { episodeNumber: "asc" },
      },
    },
  });

  if (!novel) {
    return null;
  }

  return {
    id: novel.id,
    title: novel.title,
    synopsis: novel.synopsis,
    targetWordCount: novel.targetWordCount,
    createdAt: novel.createdAt.toISOString(),
    updatedAt: novel.updatedAt.toISOString(),
    episodes: novel.episodes.map((episode) => ({
      id: episode.id,
      episodeNumber: episode.episodeNumber,
      title: episode.title,
      content: episode.content,
      wordCount: episode.wordCount,
      dialogueRatio: episode.dialogueRatio,
      emotionScore: episode.emotionScore,
      createdAt: episode.createdAt.toISOString(),
      updatedAt: episode.updatedAt.toISOString(),
    })),
    copiedAt: new Date().toISOString(),
  };
}