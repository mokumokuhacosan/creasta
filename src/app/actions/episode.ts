"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import {
  saveEpisodeForOwner,
  type SaveEpisodeInput,
  type SaveEpisodeResult,
} from "@/server/episodes";

export async function saveEpisode(
  input: SaveEpisodeInput
): Promise<SaveEpisodeResult> {
  try {
    const userId = await requireUserId();
    const result = await saveEpisodeForOwner(userId, input);

    if (!result.error) {
      revalidatePath(`/novels/${input.novelId}`);
      revalidatePath("/");
    }

    return result;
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