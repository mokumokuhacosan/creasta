"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export type SaveSandaiEntryInput = {
    topics: string[];
    durationMinutes: number;
    content: string;
};

export type SaveSandaiEntryResult = {
    error?: string;
    id?: string;
};

const ALLOWED_DURATIONS = [5, 10, 15, 30];

export async function saveSandaiEntry(
    input: SaveSandaiEntryInput
): Promise<SaveSandaiEntryResult> {
    const topics = input.topics.map((topic) => topic.trim());
    const content = input.content;

    if (topics.length !== 3 || topics.some((topic) => topic.length === 0)) {
        return { error: "お題を3つそろえてください。" };
    }

    if (!ALLOWED_DURATIONS.includes(input.durationMinutes)) {
        return { error: "制限時間が正しくありません。" };
    }

    try {
        const created = await prisma.sandaiEntry.create({
            data: {
                topics,
                durationMinutes: input.durationMinutes,
                content,
                wordCount: content.length,
            },
            select: { id: true },
        });

        revalidatePath("/sandai");
        return { id: created.id };
    } catch (err) {
        console.error("Failed to save sandai entry:", err);
        return {
            error: "記録の保存中にエラーが発生しました。時間をおいて再度お試しください。",
        };
    }
}

export async function deleteSandaiEntry(
    id: string
): Promise<{ error?: string }> {
    const trimmedId = id.trim();
    if (!trimmedId) {
        return { error: "削除対象の記録が見つかりません。" };
    }

    try {
        await prisma.sandaiEntry.delete({ where: { id: trimmedId } });
        revalidatePath("/sandai");
        return {};
    } catch (err) {
        console.error("Failed to delete sandai entry:", err);
        return {
            error: "記録の削除中にエラーが発生しました。時間をおいて再度お試しください。",
        };
    }
}