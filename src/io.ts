import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import { ensureParent, PROJECT_ROOT } from "./paths";

export async function readJson<T>(
  path: string,
  schema: z.ZodType<T>,
): Promise<T> {
  const raw = await readFile(path, "utf8");
  return schema.parse(JSON.parse(raw));
}

export async function writeJson(path: string, value: unknown): Promise<void> {
  await ensureParent(path);
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export function resolveFromProject(path: string): string {
  return resolve(PROJECT_ROOT, path);
}

export function normalizeSlash(path: string): string {
  return path.replaceAll("\\", "/");
}
