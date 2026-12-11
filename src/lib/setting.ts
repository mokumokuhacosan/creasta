export type PresetName = "standard" | "night" | "manuscript";
export type ThemeName = "light" | "dark" | "system";

export type FontSetting = {
  fontSize: number;
  preset: PresetName;
  theme: ThemeName;
};
export type LayoutPreset = {
  label: string;
  backgroundColor: string;
  color: string;
  fontFamily: string;
  lineHeight: number;
  letterSpacing: string;
};

const SETTINGS_KEY: string = "creasta-settings";
export const DEFAULT_SETTINGS: FontSetting = { fontSize: 16, preset: "standard", theme: "system" };
export const LAYOUT_PRESETS: Record<PresetName, LayoutPreset> = {
  standard: {
    label: "標準",
    backgroundColor: "#fcfcfb",
    color: "#27272a",
    fontFamily: '"Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif',
    lineHeight: 1.8,
    letterSpacing: "0",
  },
  night: {
    label: "夜間",
    backgroundColor: "#1b1b1f",
    color: "#e7e5e4",
    fontFamily: '"Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif',
    lineHeight: 1.8,
    letterSpacing: "0",
  },
  manuscript: {
    label: "原稿風",
    backgroundColor: "#f6f1e5",
    color: "#292524",
    fontFamily: '"Hiragino Mincho ProN", "Yu Mincho", serif',
    lineHeight: 2.2,
    letterSpacing: "0.04em",
  },
};

export function loadSettings(): FontSetting {
    const loadRawData: string | null = localStorage.getItem(SETTINGS_KEY);
    if(!loadRawData) {
        return DEFAULT_SETTINGS;
    }
    try {
        const parsed = JSON.parse(loadRawData) as FontSetting;
        return {...DEFAULT_SETTINGS, ...parsed};
    } catch(error) {
        console.error(error);
        return DEFAULT_SETTINGS;
    }
    
}

export function saveSettings(saveData: FontSetting): void {
    const saveRawData = JSON.stringify(saveData);
    localStorage.setItem(SETTINGS_KEY,saveRawData);
}

export function applyTheme(theme: ThemeName): void {
  const prefersDark = window.matchMedia(
    "(prefers-color-scheme: dark)"
  ).matches;
  const isDark = theme === "dark" || (theme === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
}