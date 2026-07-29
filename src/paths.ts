import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";

export const PROJECT_ROOT = resolve(import.meta.dir, "..");
export const GENERATED_DIR = resolve(PROJECT_ROOT, "generated");
export const PUBLIC_GENERATED_DIR = resolve(
  PROJECT_ROOT,
  "public",
  "generated",
);
export const DIST_DIR = resolve(PROJECT_ROOT, "dist");

export async function ensureParent(path: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
}

export async function ensureRuntimeDirectories(): Promise<void> {
  await Promise.all([
    mkdir(GENERATED_DIR, { recursive: true }),
    mkdir(PUBLIC_GENERATED_DIR, { recursive: true }),
    mkdir(DIST_DIR, { recursive: true }),
  ]);
}
