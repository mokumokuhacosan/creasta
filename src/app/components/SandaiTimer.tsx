"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { saveSandaiEntry } from "../actions/sandai";
import { pickRandomTopic } from "@/lib/sandaiTopics";
import {
    DEFAULT_SETTINGS,
    LAYOUT_PRESETS,
    loadSettings,
    type FontSetting,
} from "@/lib/setting";

type TopicSlot = {
    mode: "random" | "input";
    value: string;
};

type Phase = "idle" | "running" | "finished";

const DURATIONS = [5, 10, 15, 30];
const DRAFT_KEY = "creasta-sandai-draft";

function formatTime(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function SandaiTimer() {
    const router = useRouter();
    const [slots, setSlots] = useState<TopicSlot[]>([
        { mode: "random", value: "" },
        { mode: "random", value: "" },
        { mode: "random", value: "" },
    ]);
    const [duration, setDuration] = useState(10);
    const [phase, setPhase] = useState<Phase>("idle");
    const [remaining, setRemaining] = useState(10 * 60);
    const [content, setContent] = useState("");
    const [message, setMessage] = useState("");
    const [settings, setSettings] = useState<FontSetting>(DEFAULT_SETTINGS);
    const savedRef = useRef(false);

    useEffect(() => {
        setSettings(loadSettings());
        setSlots((prev) => {
            const picked: string[] = [];
            return prev.map((slot) => {
                if (slot.mode !== "random") return slot;
                const topic = pickRandomTopic(picked);
                picked.push(topic);
                return { ...slot, value: topic };
            });
        });
    }, []);

    useEffect(() => {
        setSettings(loadSettings());
        const rawDraft = localStorage.getItem(DRAFT_KEY);
        if (rawDraft) {
            try {
                const draft = JSON.parse(rawDraft) as {
                    topics: string[];
                    duration: number;
                    content: string;
                };
                if (draft.topics.length === 3 && draft.content.length > 0) {
                    setSlots(
                        draft.topics.map((topic) => ({ mode: "input", value: topic }))
                    );
                    setDuration(draft.duration);
                    setRemaining(draft.duration * 60);
                    setContent(draft.content);
                    setMessage("下書きを戻したよ。開始を押すと続きから書けるよ。");
                    return;
                }
            } catch {
                localStorage.removeItem(DRAFT_KEY);
            }
        }
        setSlots((prev) => {
            const picked: string[] = [];
            return prev.map((slot) => {
                if (slot.mode !== "random") return slot;
                const topic = pickRandomTopic(picked);
                picked.push(topic);
                return { ...slot, value: topic };
            });
        });
    }, []);

    const finish = async (reason: "timeup" | "manual") => {
        if (savedRef.current) return;
        savedRef.current = true;
        setPhase("finished");
        const result = await saveSandaiEntry({
            topics: slots.map((slot) => slot.value.trim()),
            durationMinutes: duration,
            content,
        });
        if (result.error) {
            savedRef.current = false;
            setMessage(result.error);
        } else {
            localStorage.removeItem(DRAFT_KEY);
            setMessage(
                reason === "timeup"
                    ? "時間切れ。記録を保存したよ。"
                    : "記録を保存したよ。"
            );
            router.refresh();
        }
    };

    useEffect(() => {
        if (phase !== "running") return;
        localStorage.setItem(
            DRAFT_KEY,
            JSON.stringify({
                topics: slots.map((slot) => slot.value),
                duration,
                content,
            })
        );
    }, [phase, slots, duration, content]);

    useEffect(() => {
        if (phase === "running" && remaining === 0) {
            void finish("timeup");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phase, remaining]);

    const layoutPreset = LAYOUT_PRESETS[settings.preset];

    const handleModeChange = (index: number, mode: "random" | "input") => {
        setSlots((prev) =>
            prev.map((slot, i) => {
                if (i !== index) return slot;
                if (mode === "random") {
                    const others = prev
                        .filter((_, j) => j !== index)
                        .map((other) => other.value);
                    return { mode, value: pickRandomTopic(others) };
                }
                return { mode, value: "" };
            })
        );
    };

    const handleReroll = (index: number) => {
        setSlots((prev) =>
            prev.map((slot, i) => {
                if (i !== index) return slot;
                const others = prev
                    .filter((_, j) => j !== index)
                    .map((other) => other.value);
                return { ...slot, value: pickRandomTopic(others) };
            })
        );
    };

    const handleStart = () => {
        if (slots.some((slot) => slot.value.trim().length === 0)) {
            setMessage("お題を3つそろえてから始めてね。");
            return;
        }
        savedRef.current = false;
        setMessage("");
        setRemaining(duration * 60);
        setPhase("running");
    };

    const handleReset = () => {
        setPhase("idle");
        setContent("");
        setMessage("");
        setRemaining(duration * 60);
    };

    return (
        <section className="space-y-4">
            <div className="space-y-2">
                {slots.map((slot, index) => (
                    <div key={index} className="flex flex-wrap items-center gap-2">
                        <span className="text-sm text-zinc-500 dark:text-zinc-400">
                            お題{index + 1}
                        </span>
                        <button
                            type="button"
                            disabled={phase === "running"}
                            onClick={() => handleModeChange(index, "random")}
                            className={`px-2 py-1 text-xs ${slot.mode === "random"
                                ? "font-semibold underline underline-offset-4"
                                : "text-zinc-500 dark:text-zinc-400"
                                }`}
                        >
                            ランダム
                        </button>
                        <button
                            type="button"
                            disabled={phase === "running"}
                            onClick={() => handleModeChange(index, "input")}
                            className={`px-2 py-1 text-xs ${slot.mode === "input"
                                ? "font-semibold underline underline-offset-4"
                                : "text-zinc-500 dark:text-zinc-400"
                                }`}
                        >
                            入力
                        </button>
                        {slot.mode === "random" ? (
                            <>
                                <span className="text-base font-medium">{slot.value}</span>
                                <button
                                    type="button"
                                    disabled={phase === "running"}
                                    onClick={() => handleReroll(index)}
                                    className="px-2 py-1 text-xs text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                                >
                                    引き直す
                                </button>
                            </>
                        ) : (
                            <input
                                value={slot.value}
                                disabled={phase === "running"}
                                onChange={(event) =>
                                    setSlots((prev) =>
                                        prev.map((s, i) =>
                                            i === index ? { ...s, value: event.target.value } : s
                                        )
                                    )
                                }
                                placeholder="お題を入力"
                                className="rounded-md border border-zinc-300 bg-white px-3 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                            />
                        )}
                    </div>
                ))}
            </div>

            <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-1">
                    {DURATIONS.map((minutes) => (
                        <button
                            key={minutes}
                            type="button"
                            disabled={phase === "running"}
                            onClick={() => {
                                setDuration(minutes);
                                setRemaining(minutes * 60);
                            }}
                            className={`rounded-full px-3 py-1 text-xs ${duration === minutes
                                ? "bg-indigo-600 text-white"
                                : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                                }`}
                        >
                            {minutes}分
                        </button>
                    ))}
                </div>
                <span className="text-lg font-medium tabular-nums">
                    {formatTime(remaining)}
                </span>
                {phase !== "running" ? (
                    <button
                        type="button"
                        onClick={handleStart}
                        className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
                    >
                        開始
                    </button>
                ) : null}
                {phase === "running" ? (
                    <button
                        type="button"
                        onClick={() => void finish("manual")}
                        className="rounded-md border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700"
                    >
                        終わって保存
                    </button>
                ) : null}
                {phase === "finished" ? (
                    <button
                        type="button"
                        onClick={handleReset}
                        className="px-2 py-1 text-sm text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                    >
                        もう一度
                    </button>
                ) : null}
            </div>

            <textarea
                value={content}
                disabled={phase !== "running"}
                onChange={(event) => setContent(event.target.value)}
                placeholder={
                    phase === "running" ? "ここに書いてね" : "開始を押すと書けるようになるよ"
                }
                className="block min-h-72 w-full resize-y rounded-md border border-zinc-300 p-3 dark:border-zinc-700"
                style={{
                    fontSize: settings.fontSize,
                    backgroundColor: layoutPreset.backgroundColor,
                    color: layoutPreset.color,
                    fontFamily: layoutPreset.fontFamily,
                    lineHeight: layoutPreset.lineHeight,
                    letterSpacing: layoutPreset.letterSpacing,
                }}
            />

            <div className="flex items-center justify-between text-sm text-zinc-500 dark:text-zinc-400">
                <span>{content.length}字</span>
                {message ? <span>{message}</span> : null}
            </div>
        </section>
    );
}