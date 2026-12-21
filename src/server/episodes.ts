import { prisma } from "@/lib/prisma";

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

export async function saveEpisodeForOwner(
  ownerId: string,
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

  const novel = await prisma.novel.findFirst({
    where: { id: input.novelId, ownerId },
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

  return { episodeId: saved.id };
}