"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";

export type SaveEpisodeInput = {
  id?: string;
  novelId: string;
  episodeNumber: number;
  title: string;
  content: string;
  confirmOverwrite?: boolean;
};

export type SaveEpisodeResult = {
  error?: string;
  requiresOverwriteConfirm?: boolean;
  episodeId?: string;
};

export async function saveEpisode(
  input: SaveEpisodeInput
): Promise<SaveEpisodeResult> {
  const title = input.title.trim();
  const content = input.content;

  if (!input.novelId) {
    return { error: "作品IDが指定されていません。" };
  }
  if (!Number.isInteger(input.episodeNumber) || input.episodeNumber < 1) {
    return { error: "話数は1以上の整数で入力してください。" };
  }
  if (!title) {
    return { error: "エピソードタイトルを入力してください。" };
  }

  try {
    const userId = await requireUserId();
    const novel = await prisma.novel.findFirst({
      where: { id: input.novelId, ownerId: userId },
      select: { id: true },
    });

    if (!novel) {
      return { error: "保存先の作品が見つかりません。" };
    }
    const existingByNumber = await prisma.episode.findUnique({
      where: {
        novelId_episodeNumber: {
          novelId: input.novelId,
          episodeNumber: input.episodeNumber,
        },
      },
      select: { id: true },
    });

    const isOverwritingOther =
      existingByNumber !== null && existingByNumber.id !== input.id;

    if (isOverwritingOther && !input.confirmOverwrite) {
      return {
        requiresOverwriteConfirm: true,
        error: `第${input.episodeNumber}話はすでに存在します。チェックを押して上書きを確定してください。`,
      };
    }
    const wordCount = content.replace(/\s+/g, "").length;
    const dialogueRatio = 0;

    const targetId = isOverwritingOther ? existingByNumber.id : input.id;
    if (targetId) {
      const target = await prisma.episode.findFirst({
        where: { id: targetId, novelId: input.novelId },
        select: { id: true },
      });

      if (!target) {
        return { error: "保存先の話が見つかりません。" };
      }
    }

    const saved = targetId
      ? await prisma.episode.update({
        where: { id: targetId },
        data: {
          episodeNumber: input.episodeNumber,
          title,
          content,
          wordCount,
          dialogueRatio,
        },
        select: { id: true },
      })
      : await prisma.episode.create({
        data: {
          novelId: input.novelId,
          episodeNumber: input.episodeNumber,
          title,
          content,
          wordCount,
          dialogueRatio,
        },
        select: { id: true },
      });

    revalidatePath(`/novels/${input.novelId}`);
    revalidatePath("/");

    return { episodeId: saved.id };
  } catch (err) {
    console.error("saveEpisode error:", err);
    return { error: "エピソードの保存中にエラーが発生しました。" };
  }
}

export async function deleteEpisode(params: {
  episodeId: string;
  novelId: string;
}): Promise<{ error?: string }> {
  if (!params.episodeId || !params.novelId) {
    return { error: "削除対象が特定できません。" };
  }

  try {
    const userId = await requireUserId();
    const novel = await prisma.novel.findFirst({
      where: { id: params.novelId, ownerId: userId },
      select: { id: true },
    });

    if (!novel) {
      return { error: "削除対象の作品が見つかりません。" };
    }

    const deleted = await prisma.episode.deleteMany({
      where: { id: params.episodeId, novelId: params.novelId },
    });

    if (deleted.count === 0) {
      return { error: "削除対象の話が見つかりません。" };
    }

    revalidatePath(`/novels/${params.novelId}`);
    revalidatePath("/");
    return {};
  } catch (err) {
    console.error("deleteEpisode error:", err);
    return { error: "エピソードの削除中にエラーが発生しました。" };
  }
}