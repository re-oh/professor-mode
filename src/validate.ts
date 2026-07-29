import type { LecturePlan, SourceBundle } from "./domain";
import {
  estimateNarrationSeconds,
  flattenBeats,
  planDurationSeconds,
} from "./timing";

export interface ValidationReport {
  errors: string[];
  warnings: string[];
  durationSeconds: number;
  narrationWords: number;
}

export function validateLecture(
  plan: LecturePlan,
  sources?: SourceBundle,
): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const beats = flattenBeats(plan);
  const ids = new Set<string>();
  const sourceIds = new Set(sources?.chunks.map((chunk) => chunk.id) ?? []);
  let narrationWords = 0;
  let secondsSinceRecap = 0;

  for (const beat of beats) {
    if (ids.has(beat.id)) errors.push(`Duplicate beat id: ${beat.id}`);
    ids.add(beat.id);
    narrationWords += beat.narration
      .trim()
      .split(/\s+/u)
      .filter(Boolean).length;

    const estimated = estimateNarrationSeconds(beat.narration);
    const duration = Math.max(beat.durationSeconds, estimated);
    secondsSinceRecap += duration;
    if (beat.durationSeconds + 1 < estimated) {
      warnings.push(
        `${beat.id}: declared ${beat.durationSeconds.toFixed(1)}s but narration needs about ${estimated.toFixed(1)}s`,
      );
    }
    if (beat.sourceRefs.length === 0) {
      warnings.push(`${beat.id}: no source references`);
    }
    if (beat.mode === "teach" && beat.visual.changeEverySeconds > 12) {
      errors.push(`${beat.id}: teaching motion interval exceeds 12 seconds`);
    }
    if (beat.mode === "recap") {
      if (beat.durationSeconds < 30 || beat.durationSeconds > 60) {
        errors.push(`${beat.id}: recap must last 30-60 seconds`);
      }
      if (!beat.noteCue || !beat.retrievalQuestion || !beat.retrievalAnswer) {
        errors.push(
          `${beat.id}: recap needs note guidance and retrieval practice`,
        );
      }
      if (beat.visual.ambientMotion !== "none") {
        errors.push(`${beat.id}: recap background must become still`);
      }
      if (secondsSinceRecap > 660 && plan.targetMinutes >= 12) {
        warnings.push(
          `${beat.id}: recap arrived after ${Math.round(secondsSinceRecap / 60)} minutes`,
        );
      }
      secondsSinceRecap = 0;
    }
    for (const reference of beat.sourceRefs) {
      if (sources && !sourceIds.has(reference)) {
        errors.push(`${beat.id}: unknown source reference ${reference}`);
      }
    }
    if (beat.visual.kind === "equation" && !beat.visual.equation) {
      errors.push(`${beat.id}: equation visual has no equation`);
    }
    if (
      beat.visual.kind === "derivation" &&
      beat.visual.derivation.length < 2
    ) {
      errors.push(`${beat.id}: derivation visual needs at least two steps`);
    }
    if (beat.visual.kind === "diagram" && beat.visual.nodes.length < 2) {
      errors.push(`${beat.id}: diagram visual needs at least two nodes`);
    }
    if (beat.visual.kind === "code" && !beat.visual.code) {
      errors.push(`${beat.id}: code visual has no code`);
    }
  }

  const durationSeconds = planDurationSeconds(plan);
  const targetSeconds = plan.targetMinutes * 60;
  const drift = Math.abs(durationSeconds - targetSeconds) / targetSeconds;
  if (drift > 0.2) {
    warnings.push(
      `Runtime ${Math.round(durationSeconds / 60)}m differs from target ${plan.targetMinutes}m by ${Math.round(drift * 100)}%`,
    );
  }
  if (beats.length < 3)
    errors.push("Lecture needs at least three visual beats");
  if (plan.targetMinutes >= 12) {
    const recapCount = beats.filter((beat) => beat.mode === "recap").length;
    const minimumRecaps = Math.max(1, Math.floor(plan.targetMinutes / 10));
    if (recapCount < minimumRecaps) {
      errors.push(
        `Lecture needs at least ${minimumRecaps} recap breaks; found ${recapCount}`,
      );
    }
  }

  return { errors, warnings, durationSeconds, narrationWords };
}

export function assertLectureValid(
  plan: LecturePlan,
  sources?: SourceBundle,
): ValidationReport {
  const report = validateLecture(plan, sources);
  if (report.errors.length > 0) {
    throw new Error(
      `Lecture validation failed:\n- ${report.errors.join("\n- ")}`,
    );
  }
  return report;
}
