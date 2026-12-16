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