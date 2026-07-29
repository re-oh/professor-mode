#!/usr/bin/env bun
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { writeCompanionDocs } from "./companion";
import { createDemoPlan } from "./demo-plan";
import {
  LecturePlanSchema,
  SourceBundleSchema,
  type LecturePlan,
} from "./domain";
import { ingestSources } from "./ingest";
import { readJson, writeJson } from "./io";
import { planWithOpenAI } from "./plan";
import { teachingContract } from "./plan";
import {
  DIST_DIR,
  ensureRuntimeDirectories,
  GENERATED_DIR,
  PROJECT_ROOT,
} from "./paths";
import { renderLecture, type RenderQuality } from "./render";
import { formatClock } from "./timing";
import { beatSeconds, planDurationSeconds } from "./timing";
import { assertLectureValid } from "./validate";
import {
  listElevenLabsVoices,
  narrateWithElevenLabs,
  narrateWithSapi,
} from "./voice";

type Flags = Record<string, string | boolean>;

function parseArgs(values: string[]): { positional: string[]; flags: Flags } {
  const positional: string[] = [];
  const flags: Flags = {};
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    if (!value) continue;
    if (!value.startsWith("--")) {
      positional.push(value);
      continue;
    }
    const [rawKey, inlineValue] = value.slice(2).split("=", 2);
    if (!rawKey) continue;
    if (inlineValue !== undefined) {
      flags[rawKey] = inlineValue;
      continue;
    }
    const next = values[index + 1];
    if (next && !next.startsWith("--")) {
      flags[rawKey] = next;
      index += 1;
    } else {
      flags[rawKey] = true;
    }
  }
  return { positional, flags };
}

function flag(
  flags: Flags,
  name: string,
  fallback?: string,
): string | undefined {
  const value = flags[name];
  return typeof value === "string" ? value : fallback;
}

function numberFlag(flags: Flags, name: string, fallback: number): number {
  const value = Number(flag(flags, name, String(fallback)));
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`--${name} must be a positive number`);
  }
  return value;
}

function hasCommand(command: string, versionArgs = ["--version"]): boolean {
  const result = spawnSync(command, versionArgs, {
    cwd: PROJECT_ROOT,
    stdio: "ignore",
    shell: process.platform === "win32",
  });
  return result.status === 0;
}

function printHelp(): void {
  console.log(
    `
Professor Mode — source material to rigorous lecture video

Commands:
  professor doctor
  professor ingest <file-or-folder> [--out generated/sources.json]
  professor plan [--sources generated/sources.json] [--minutes 45] [--topic "..."]
  professor validate [--plan generated/lecture.json]
  professor contract
  professor pilot [--plan generated/lecture.json] [--seconds 120] [--out generated/pilot.json]
  professor voices
  professor voice [--plan generated/lecture.json] [--voice-id ID]
  professor render [--plan generated/lecture.json] [--quality preview|final] [--out PATH]
  professor make <file-or-folder> [--minutes 45] [--topic "..."] [--voice-id ID]
  professor demo [--voice elevenlabs|none|sapi] [--quality preview|final]

Production narration defaults to ElevenLabs and requires ELEVENLABS_API_KEY plus
ELEVENLABS_VOICE_ID (or --voice-id). SAPI is an explicit diagnostic fallback only.
`.trim(),
  );
}

async function doctor(): Promise<void> {
  const checks = [
    ["bun", hasCommand("bun")],
    ["node", hasCommand("node")],
    ["ffmpeg", hasCommand("ffmpeg", ["-version"])],
    ["ffprobe", hasCommand("ffprobe", ["-version"])],
  ] as const;
  console.log("Professor Mode doctor\n");
  for (const [name, ok] of checks) {
    console.log(`${ok ? "OK " : "ERR"} ${name}`);
  }
  console.log(
    `${process.env.OPENAI_API_KEY ? "OK " : "INFO"} OPENAI_API_KEY ${process.env.OPENAI_API_KEY ? "configured" : "not configured (API planning unavailable)"}`,
  );
  const elevenKey = process.env.ELEVENLABS_API_KEY ?? process.env.XI_API_KEY;
  console.log(
    `${elevenKey ? "OK " : "ERR"} ELEVENLABS_API_KEY ${elevenKey ? "configured" : "not configured"}`,
  );
  console.log(
    `${process.env.ELEVENLABS_VOICE_ID ? "OK " : "ERR"} ELEVENLABS_VOICE_ID ${process.env.ELEVENLABS_VOICE_ID ? "configured" : "not configured"}`,
  );
  if (checks.some(([, ok]) => !ok)) process.exitCode = 1;
}

async function validateAndReport(
  plan: LecturePlan,
  sourcePath?: string,
): Promise<void> {
  const sources = sourcePath
    ? await readJson(sourcePath, SourceBundleSchema)
    : undefined;
  const report = assertLectureValid(plan, sources);
  console.log(
    `Valid lecture: ${formatClock(report.durationSeconds)}, ${report.narrationWords} narration words`,
  );
  for (const warning of report.warnings) console.warn(`WARN ${warning}`);
}

async function applyNarration(
  plan: LecturePlan,
  provider: string,
  flags: Flags,
): Promise<LecturePlan> {
  if (provider === "none") return plan;
  if (provider === "sapi") {
    console.warn(
      "Using Windows SAPI diagnostic narration. Production output should use ElevenLabs.",
    );
    return narrateWithSapi(plan, {
      voice: flag(flags, "voice"),
      rate: Number(flag(flags, "rate", "-1")),
    });
  }
  if (provider !== "elevenlabs") {
    throw new Error(`Unknown voice provider: ${provider}`);
  }
  return narrateWithElevenLabs(plan, {
    voiceId: flag(flags, "voice-id"),
    modelId: flag(flags, "voice-model"),
  });
}

function createPilot(plan: LecturePlan, targetSeconds: number): LecturePlan {
  let elapsed = 0;
  const chapters: LecturePlan["chapters"] = [];
  let recap: LecturePlan["chapters"][number]["beats"][number] | undefined;

  for (const chapter of plan.chapters) {
    const beats: typeof chapter.beats = [];
    for (const beat of chapter.beats) {
      if (!recap && beat.mode === "recap") recap = structuredClone(beat);
      const duration = beatSeconds(beat);
      if (elapsed + duration > targetSeconds && beats.length > 0) break;
      beats.push(structuredClone(beat));
      elapsed += duration;
    }
    if (beats.length > 0) {
      chapters.push({ ...chapter, beats });
    }
    if (elapsed >= targetSeconds) break;
  }

  if (
    recap &&
    !chapters.some((chapter) =>
      chapter.beats.some((beat) => beat.mode === "recap"),
    )
  ) {
    const lastChapter = chapters.at(-1);
    if (lastChapter) lastChapter.beats.push(recap);
  }
  const pilot = { ...plan, chapters };
  pilot.targetMinutes = planDurationSeconds(pilot) / 60;
  return pilot;
}

async function main(): Promise<void> {
  await ensureRuntimeDirectories();
  const [command = "help", ...rest] = process.argv.slice(2);
  const { positional, flags } = parseArgs(rest);
  const sourcesPath = resolve(
    flag(flags, "sources", resolve(GENERATED_DIR, "sources.json")) ?? "",
  );
  const planPath = resolve(
    flag(flags, "plan", resolve(GENERATED_DIR, "lecture.json")) ?? "",
  );

  if (command === "help" || command === "--help" || command === "-h") {
    printHelp();
    return;
  }
  if (command === "doctor") {
    await doctor();
    return;
  }
  if (command === "contract") {
    console.log(teachingContract());
    return;
  }
  if (command === "ingest") {
    const input = positional[0];
    if (!input) throw new Error("ingest requires a file or folder");
    const bundle = await ingestSources(input);
    const output = resolve(
      flag(flags, "out", resolve(GENERATED_DIR, "sources.json")) ?? "",
    );
    await writeJson(output, bundle);
    console.log(
      `Ingested ${bundle.files.length} files into ${bundle.chunks.length} source chunks: ${output}`,
    );
    return;
  }
  if (command === "plan") {
    const sources = await readJson(sourcesPath, SourceBundleSchema);
    const plan = await planWithOpenAI(sources, {
      minutes: numberFlag(flags, "minutes", 45),
      topic: flag(flags, "topic"),
      audience: flag(flags, "audience"),
      model: flag(flags, "model"),
    });
    await validateAndReport(plan, sourcesPath);
    await writeJson(planPath, plan);
    await writeCompanionDocs(plan, sources, GENERATED_DIR);
    console.log(`Wrote lecture plan: ${planPath}`);
    return;
  }
  if (command === "validate") {
    const plan = await readJson(planPath, LecturePlanSchema);
    await validateAndReport(
      plan,
      flag(flags, "sources", sourcesPath) ? sourcesPath : undefined,
    );
    return;
  }
  if (command === "pilot") {
    const plan = await readJson(planPath, LecturePlanSchema);
    const pilot = createPilot(plan, numberFlag(flags, "seconds", 120));
    const output = resolve(
      flag(flags, "out", resolve(GENERATED_DIR, "pilot.json")) ?? "",
    );
    assertLectureValid(pilot);
    await writeJson(output, pilot);
    console.log(
      `Pilot plan: ${formatClock(planDurationSeconds(pilot))} written to ${output}`,
    );
    return;
  }
  if (command === "voices") {
    const voices = await listElevenLabsVoices();
    for (const voice of voices) {
      const labels = Object.values(voice.labels).filter(Boolean).join(", ");
      console.log(
        `${voice.voiceId}\t${voice.name}\t${voice.category}${labels ? `\t${labels}` : ""}`,
      );
    }
    return;
  }
  if (command === "voice") {
    const plan = await readJson(planPath, LecturePlanSchema);
    const narrated = await applyNarration(
      plan,
      flag(flags, "provider", "elevenlabs") ?? "elevenlabs",
      flags,
    );
    await writeJson(planPath, narrated);
    console.log(`Narration attached to ${planPath}`);
    return;
  }
  if (command === "render") {
    const plan = await readJson(planPath, LecturePlanSchema);
    await validateAndReport(plan);
    const quality = (flag(flags, "quality", "preview") ??
      "preview") as RenderQuality;
    if (quality !== "preview" && quality !== "final") {
      throw new Error("--quality must be preview or final");
    }
    const output = resolve(
      flag(
        flags,
        "out",
        resolve(
          DIST_DIR,
          quality === "preview" ? "preview.mp4" : "lecture.mp4",
        ),
      ) ?? "",
    );
    console.log(`Rendering ${quality}: ${output}`);
    await renderLecture(plan, { output, quality, captions: true });
    return;
  }
  if (command === "demo") {
    const sources = await ingestSources(
      resolve(PROJECT_ROOT, "examples", "terrain-lod.md"),
    );
    let plan = createDemoPlan(sources);
    const provider = flag(flags, "voice", "elevenlabs") ?? "elevenlabs";
    plan = await applyNarration(plan, provider, flags);
    assertLectureValid(plan, sources);
    await writeJson(sourcesPath, sources);
    await writeJson(planPath, plan);
    await writeCompanionDocs(plan, sources, GENERATED_DIR);
    const quality = (flag(flags, "quality", "preview") ??
      "preview") as RenderQuality;
    const output = resolve(
      flag(flags, "out", resolve(DIST_DIR, "professor-mode-demo.mp4")) ?? "",
    );
    await renderLecture(plan, { output, quality, captions: true });
    console.log(`Demo rendered: ${output}`);
    return;
  }
  if (command === "make") {
    const input = positional[0];
    if (!input) throw new Error("make requires a file or folder");
    const sources = await ingestSources(input);
    await writeJson(sourcesPath, sources);
    let plan = await planWithOpenAI(sources, {
      minutes: numberFlag(flags, "minutes", 45),
      topic: flag(flags, "topic"),
      audience: flag(flags, "audience"),
      model: flag(flags, "model"),
    });
    assertLectureValid(plan, sources);
    plan = await applyNarration(plan, "elevenlabs", flags);
    assertLectureValid(plan, sources);
    await writeJson(planPath, plan);
    await writeCompanionDocs(plan, sources, GENERATED_DIR);
    const output = resolve(
      flag(flags, "out", resolve(DIST_DIR, "lecture.mp4")) ?? "",
    );
    await renderLecture(plan, {
      output,
      quality: "final",
      captions: true,
    });
    console.log(`Lecture rendered: ${output}`);
    return;
  }

  throw new Error(`Unknown command: ${command}`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\nProfessor Mode failed: ${message}`);
  process.exitCode = 1;
});
