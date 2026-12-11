export type FontSetting = {
    fontSize: number;
};
const SETTINGS_KEY: string = "creasta-settings";
export const DEFAULT_SETTINGS: FontSetting = { fontSize: 16 };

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