export type EpisodeMetrics = {
    wordCount: number;
    dialogueCharCount: number;
    dialogueRatio: number;
};

export function calculateEpisodeMetrics(content: string): EpisodeMetrics {
    const normalized = content.replace(/\r\n/g, "\n");
    const textWithoutNewlines = normalized.replace(/\n/g,"");
    const wordCount = [...textWithoutNewlines].length;

    if(wordCount === 0) {
        return {
            wordCount: 0,
            dialogueCharCount: 0,
            dialogueRatio: 0,
        };
    };

    const matches = normalized.match(/「[\s\S]*?」/g) ?? [];
    let dialogueCharCount = 0;

    for(const quote of matches) {
        const inner = quote.slice(1,-1).replace(/\n/g, "");
        dialogueCharCount += [...inner].length;
    }

    const rawRatio = (dialogueCharCount / wordCount) * 100;
    const dialogueRatio = Math.round(rawRatio * 10) / 10;

    return {
        wordCount,
        dialogueCharCount,
        dialogueRatio,
    };
};