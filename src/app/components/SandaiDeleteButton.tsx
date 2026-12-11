"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteSandaiEntry } from "../actions/sandai";
import { DeleteConfirmModal } from "./DeleteConfirmModal";

export function SandaiDeleteButton({
    id,
    redirectTo,
}: {
    id: string;
    redirectTo?: string;
}) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const handleConfirm = async () => {
        setIsLoading(true);
        setErrorMessage("");
        const result = await deleteSandaiEntry(id);
        setIsLoading(false);
        if (result.error) {
            setErrorMessage(result.error);
            return;
        }
        setOpen(false);
        if (redirectTo) {
            router.push(redirectTo);
        } else {
            router.refresh();
        }
    };

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="text-xs text-zinc-400 hover:text-red-600 dark:text-zinc-500 dark:hover:text-red-400"
            >
                この記録を削除
            </button>
            <DeleteConfirmModal
                open={open}
                title="この記録を削除しますか？"
                description="削除した三題話の記録は元に戻せません。"
                isLoading={isLoading}
                errorMessage={errorMessage}
                onClose={() => setOpen(false)}
                onConfirm={() => void handleConfirm()}
            />
        </>
    );
}