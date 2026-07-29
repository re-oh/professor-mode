import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import type { LecturePlan, RenderProps } from "./domain";
import { writeJson } from "./io";
import { GENERATED_DIR, PROJECT_ROOT } from "./paths";

export type RenderQuality = "preview" | "final";

export interface RenderOptions {
  output: string;
  quality: RenderQuality;
  captions?: boolean;
}

export async function renderLecture(
  plan: LecturePlan,
  options: RenderOptions,
): Promise<string> {
  const props: RenderProps = {
    plan,
    fps: options.quality === "preview" ? 15 : 30,
    width: 1920,
    height: 1080,
    showCaptions: options.captions ?? true,
  };
  const propsPath = resolve(GENERATED_DIR, "render-props.json");
  const outputPath = resolve(options.output);
  await writeJson(propsPath, props);

  const args = [
    "x",
    "remotion",
    "render",
    "src/remotion/index.ts",
    "Lecture",
    outputPath,
    "--props",
    propsPath,
    "--overwrite",
    "--concurrency",
    options.quality === "preview" ? "25%" : "50%",
    "--scale",
    options.quality === "preview" ? "0.5" : "1",
    "--crf",
    options.quality === "preview" ? "24" : "18",
    "--x264-preset",
    options.quality === "preview" ? "veryfast" : "medium",
  ];
  const result = spawnSync("bun", args, {
    cwd: PROJECT_ROOT,
    encoding: "utf8",
    stdio: "inherit",
  });
  if (result.status !== 0) {
    throw new Error(`Remotion render failed with exit code ${result.status}.`);
  }
  return outputPath;
}
