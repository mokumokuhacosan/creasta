import { prisma } from "@/lib/prisma";

export async function countNovelsByOwner(ownerId: string) {
  return prisma.novel.count({
    where: { ownerId },
  });
}

export async function listNovelsByOwner(ownerId: string) {
  return prisma.novel.findMany({
    where: { ownerId },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: {
        select: { episodes: true },
      },
    },
  });
}