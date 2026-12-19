export type LocalEpisodeSnapshot = {
  id: string;
  episodeNumber: number;
  title: string;
  content: string;
  wordCount: number;
  dialogueRatio: number;
  emotionScore: number;
  createdAt: string;
  updatedAt: string;
};

export type LocalNovelSnapshot = {
  id: string;
  title: string;
  synopsis: string | null;
  targetWordCount: number;
  createdAt: string;
  updatedAt: string;
  episodes: LocalEpisodeSnapshot[];
  copiedAt: string;
};

const DB_NAME = "creasta-local";
const DB_VERSION = 1;
const NOVEL_STORE_NAME = "novels";

function openLocalNovelDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(NOVEL_STORE_NAME)) {
        db.createObjectStore(NOVEL_STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}