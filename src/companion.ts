import { writeFile } from "node:fs/promises";
import type { LecturePlan, SourceBundle } from "./domain";
import { ensureParent } from "./paths";
import { beatSeconds, formatClock } from "./timing";

export async function writeCompanionDocs(
  plan: LecturePlan,
  sources: SourceBundle | undefined,
  directory: string,
): Promise<void> {
  const sourceMap = new Map(
    sources?.chunks.map((chunk) => [
      chunk.id,
      `${chunk.file}#${chunk.locator} — ${chunk.heading}`,
    ]) ?? [],
  );
  const transcript: string[] = [
    `# ${plan.title}`,
    "",
    plan.subtitle,
    "",
    `Audience: ${plan.audience}`,
    "",
  ];
  const notes: string[] = [
    `# Notes: ${plan.title}`,
    "",
    "## Learning objectives",
    "",
    ...plan.learningObjectives.map((objective) => `- ${objective}`),
    "",
  ];
  let cursor = 0;

  for (const chapter of plan.chapters) {
    transcript.push(`## ${chapter.title}`, "", chapter.summary, "");
    notes.push(`## ${chapter.title}`, "", chapter.summary, "");
    for (const beat of chapter.beats) {
      const timestamp = formatClock(cursor);
      transcript.push(
        `### ${timestamp} — ${beat.visual.title}`,
        "",
        beat.narration,
        "",
      );
      if (beat.sourceRefs.length > 0) {
        transcript.push(
          `Sources: ${beat.sourceRefs.map((id) => sourceMap.get(id) ?? id).join("; ")}`,
          "",
        );
      }
      if (beat.noteCue) notes.push(`- **${timestamp}:** ${beat.noteCue}`);
      cursor += beatSeconds(beat);
    }
    notes.push("");
  }

  notes.push(
    "## Glossary",
    "",
    ...plan.glossary.map((entry) => `- **${entry.term}:** ${entry.definition}`),
    "",
    "## Source index",
    "",
    ...(sources?.chunks.map(
      (chunk) =>
        `- \`${chunk.id}\` — ${chunk.file}#${chunk.locator} — ${chunk.heading}`,
    ) ??
      plan.bibliography.map((entry) => `- ${entry.label}: ${entry.sourceRef}`)),
    "",
  );

  const transcriptPath = `${directory}/transcript.md`;
  const notesPath = `${directory}/notes.md`;
  await ensureParent(transcriptPath);
  await Promise.all([
    writeFile(transcriptPath, `${transcript.join("\n")}\n`, "utf8"),
    writeFile(notesPath, `${notes.join("\n")}\n`, "utf8"),
  ]);
}
