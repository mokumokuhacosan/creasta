"use client";

import { useEffect, useState } from "react";
import {
    applyTheme,
    loadSettings,
    saveSettings,
    type ThemeName,
} from "@/lib/setting";

const THEME_OPTIONS: { value: ThemeName; label: string }[] = [
    { value: "light", label: "ライト" },
    { value: "dark", label: "ダーク" },
    { value: "system", label: "端末" },
];

export function ThemeSetting() {
    const [theme, setTheme] = useState<ThemeName>("system");
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        const settings = loadSettings();
        setTheme(settings.theme);
        applyTheme(settings.theme);
        setIsLoaded(true);
    }, []);

    const handleThemeChange = (nextTheme: ThemeName) => {
        const settings = loadSettings();
        saveSettings({ ...settings, theme: nextTheme });
        setTheme(nextTheme);
        applyTheme(nextTheme);
    };

    return (
        <div
            className={`flex items-center gap-1 transition-opacity ${isLoaded ? "opacity-100" : "opacity-0"
                }`}
        >
            {THEME_OPTIONS.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    onClick={() => handleThemeChange(option.value)}
                    className={`px-2 py-1 text-xs transition-colors ${theme === option.value
                        ? "font-semibold text-zinc-900 underline underline-offset-4 dark:text-zinc-100"
                        : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                        }`}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}