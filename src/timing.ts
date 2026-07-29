import type { LectureBeat, LecturePlan } from "./domain";

export const DEFAULT_FPS = 30;
export const DEFAULT_WORDS_PER_MINUTE = 142;

export function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/u).length : 0;
}

export function estimateNarrationSeconds(
  text: string,
  wordsPerMinute = DEFAULT_WORDS_PER_MINUTE,
): number {
  return Math.max(3, (countWords(text) / wordsPerMinute) * 60 + 0.8);
}

export function beatSeconds(beat: LectureBeat): number {
  return Math.max(
    beat.durationSeconds,
    estimateNarrationSeconds(beat.narration),
  );
}

export function flattenBeats(plan: LecturePlan): Array<
  LectureBeat & {
    chapterId: string;
    chapterTitle: string;
    startSeconds: number;
  }
> {
  let cursor = 0;
  return plan.chapters.flatMap((chapter) =>
    chapter.beats.map((beat) => {
      const result = {
        ...beat,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        startSeconds: cursor,
      };
      cursor += beatSeconds(beat);
      return result;
    }),
  );
}

export function planDurationSeconds(plan: LecturePlan): number {
  return flattenBeats(plan).reduce(
    (total, beat) => total + beatSeconds(beat),
    0,
  );
}

export function framesForSeconds(seconds: number, fps = DEFAULT_FPS): number {
  return Math.max(1, Math.ceil(seconds * fps));
}

export function formatClock(seconds: number): string {
  const rounded = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

export function splitCaption(text: string, progress: number): string {
  const sentences = text
    .split(/(?<=[.!?])\s+/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  if (sentences.length === 0) return "";
  const index = Math.min(
    sentences.length - 1,
    Math.floor(Math.max(0, Math.min(0.999, progress)) * sentences.length),
  );
  return sentences[index] ?? "";
}
