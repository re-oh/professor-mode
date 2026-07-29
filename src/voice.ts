import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { stat, writeFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import type { LecturePlan } from "./domain";
import { ensureParent, PROJECT_ROOT, PUBLIC_GENERATED_DIR } from "./paths";

export interface VoiceOptions {
  voice?: string;
  voiceId?: string;
  modelId?: string;
  rate?: number;
}

function run(command: string, args: string[]): string {
  const result = spawnSync(command, args, {
    cwd: PROJECT_ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} failed (${result.status}):\n${result.stderr || result.stdout}`,
    );
  }
  return result.stdout.trim();
}

export function probeAudioSeconds(path: string): number {
  const output = run("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    path,
  ]);
  const duration = Number.parseFloat(output);
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`Could not determine audio duration for ${path}`);
  }
  return duration;
}

export async function narrateWithSapi(
  plan: LecturePlan,
  options: VoiceOptions = {},
): Promise<LecturePlan> {
  if (process.platform !== "win32") {
    throw new Error("The built-in SAPI narrator is available on Windows only.");
  }
  const voice = options.voice ?? "Microsoft David Desktop";
  const rate = options.rate ?? -1;
  const textDirectory = resolve(PROJECT_ROOT, "generated", "narration-text");
  const audioDirectory = resolve(PUBLIC_GENERATED_DIR, "audio");

  for (const chapter of plan.chapters) {
    for (const beat of chapter.beats) {
      const safeId = beat.id.replace(/[^a-z0-9-]/giu, "-");
      const textPath = resolve(textDirectory, `${safeId}.txt`);
      const audioPath = resolve(audioDirectory, `${safeId}.wav`);
      await ensureParent(textPath);
      await ensureParent(audioPath);
      await writeFile(textPath, beat.narration, "utf8");
      run("powershell.exe", [
        "-NoProfile",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        resolve(PROJECT_ROOT, "scripts", "sapi.ps1"),
        "-InputPath",
        textPath,
        "-OutputPath",
        audioPath,
        "-Voice",
        voice,
        "-Rate",
        String(rate),
      ]);
      beat.durationSeconds = Math.max(
        beat.durationSeconds,
        probeAudioSeconds(audioPath) + 0.35,
      );
      beat.audioPath = `generated/audio/${basename(audioPath)}`;
    }
  }
  return plan;
}

function elevenLabsKey(): string {
  const key = process.env.ELEVENLABS_API_KEY ?? process.env.XI_API_KEY;
  if (!key) {
    throw new Error(
      "ElevenLabs narration requires ELEVENLABS_API_KEY. Set it in your environment; the skill will not substitute another production voice.",
    );
  }
  return key;
}

export interface ElevenLabsVoice {
  voiceId: string;
  name: string;
  category: string;
  description: string;
  labels: Record<string, string>;
}

export async function listElevenLabsVoices(): Promise<ElevenLabsVoice[]> {
  const response = await fetch(
    "https://api.elevenlabs.io/v2/voices?page_size=100&sort=name&sort_direction=asc",
    { headers: { "xi-api-key": elevenLabsKey() } },
  );
  if (!response.ok) {
    throw new Error(
      `ElevenLabs voice listing failed (${response.status} ${response.statusText}).`,
    );
  }
  const body = (await response.json()) as {
    voices?: Array<{
      voice_id?: string;
      name?: string;
      category?: string;
      description?: string | null;
      labels?: Record<string, string>;
    }>;
  };
  return (body.voices ?? [])
    .filter((voice) => voice.voice_id && voice.name)
    .map((voice) => ({
      voiceId: voice.voice_id ?? "",
      name: voice.name ?? "",
      category: voice.category ?? "",
      description: voice.description ?? "",
      labels: voice.labels ?? {},
    }));
}

export async function narrateWithElevenLabs(
  plan: LecturePlan,
  options: VoiceOptions = {},
): Promise<LecturePlan> {
  const apiKey = elevenLabsKey();
  const voiceId = options.voiceId ?? process.env.ELEVENLABS_VOICE_ID;
  if (!voiceId) {
    throw new Error(
      "Set ELEVENLABS_VOICE_ID or pass --voice-id. Run `bun run professor voices` after setting the API key to inspect available voices.",
    );
  }
  const modelId =
    options.modelId ??
    process.env.ELEVENLABS_MODEL_ID ??
    "eleven_multilingual_v2";
  const audioDirectory = resolve(PUBLIC_GENERATED_DIR, "audio");
  const beats = plan.chapters.flatMap((chapter) => chapter.beats);

  for (let index = 0; index < beats.length; index += 1) {
    const beat = beats[index];
    if (!beat) continue;
    const safeId = beat.id.replace(/[^a-z0-9-]/giu, "-");
    const settingsFingerprint = JSON.stringify({
      text: beat.narration,
      mode: beat.mode,
      voiceId,
      modelId,
      output: "mp3_44100_128",
    });
    const digest = createHash("sha256")
      .update(settingsFingerprint)
      .digest("hex")
      .slice(0, 12);
    const audioPath = resolve(audioDirectory, `${safeId}-${digest}.mp3`);
    const previousText = beats[index - 1]?.narration ?? "";
    const nextText = beats[index + 1]?.narration ?? "";
    try {
      const cached = await stat(audioPath);
      if (cached.size > 1_024) {
        beat.durationSeconds = Math.max(
          beat.durationSeconds,
          probeAudioSeconds(audioPath) + 0.35,
        );
        beat.audioPath = `generated/audio/${basename(audioPath)}`;
        continue;
      }
    } catch {
      // Cache miss: generate the clip.
    }
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: beat.narration,
          model_id: modelId,
          previous_text: previousText,
          next_text: nextText,
          apply_text_normalization: "auto",
          voice_settings: {
            stability: beat.mode === "recap" ? 0.72 : 0.6,
            similarity_boost: 0.8,
            style: beat.mode === "challenge" ? 0.28 : 0.18,
            use_speaker_boost: true,
          },
        }),
      },
    );
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 600);
      throw new Error(
        `ElevenLabs synthesis failed for ${beat.id} (${response.status} ${response.statusText}): ${detail}`,
      );
    }
    await ensureParent(audioPath);
    await writeFile(audioPath, new Uint8Array(await response.arrayBuffer()));
    beat.durationSeconds = Math.max(
      beat.durationSeconds,
      probeAudioSeconds(audioPath) + 0.35,
    );
    beat.audioPath = `generated/audio/${basename(audioPath)}`;
  }
  return plan;
}
