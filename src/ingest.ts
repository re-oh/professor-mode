import { createHash } from "node:crypto";
import { lstat, readFile, readdir, realpath, stat } from "node:fs/promises";
import { basename, extname, relative, resolve } from "node:path";
import type { SourceBundle, SourceChunk } from "./domain";
import { normalizeSlash } from "./io";

const TEXT_EXTENSIONS = new Set([
  ".md",
  ".mdx",
  ".txt",
  ".rst",
  ".adoc",
  ".json",
  ".yaml",
  ".yml",
  ".toml",
  ".csv",
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".py",
  ".rs",
  ".java",
  ".kt",
  ".kts",
  ".c",
  ".cc",
  ".cpp",
  ".h",
  ".hpp",
  ".cs",
  ".go",
  ".glsl",
  ".wgsl",
]);

const IGNORED_DIRECTORIES = new Set([
  ".git",
  "node_modules",
  "target",
  "dist",
  "build",
  "generated",
  ".venv",
  "venv",
  "__pycache__",
]);

function stableId(file: string, locator: string): string {
  const digest = createHash("sha256")
    .update(`${file}\0${locator}`)
    .digest("hex")
    .slice(0, 10);
  return `src-${digest}`;
}

function headingFor(lines: string[], fallback: string): string {
  for (const line of lines) {
    const markdown = line.match(/^\s{0,3}#{1,6}\s+(.+?)\s*$/u);
    if (markdown?.[1]) return markdown[1];
    const trimmed = line.trim();
    if (trimmed.length > 0 && trimmed.length <= 100) return trimmed;
  }
  return fallback;
}

export function chunkText(
  text: string,
  file: string,
  targetCharacters = 2_600,
): SourceChunk[] {
  const lines = text.replaceAll("\r\n", "\n").split("\n");
  const chunks: SourceChunk[] = [];
  let start = 0;
  let cursor = 0;

  const flush = (endExclusive: number): void => {
    const selected = lines.slice(start, endExclusive);
    const body = selected.join("\n").trim();
    if (body.length === 0) {
      start = endExclusive;
      cursor = 0;
      return;
    }
    const firstLine = start + 1;
    const lastLine = Math.max(firstLine, endExclusive);
    const locator = `L${firstLine}-L${lastLine}`;
    chunks.push({
      id: stableId(file, locator),
      file,
      locator,
      heading: headingFor(selected, basename(file)),
      text: body,
    });
    start = endExclusive;
    cursor = 0;
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    cursor += line.length + 1;
    const nextLine = lines[index + 1] ?? "";
    const isBoundary =
      line.trim() === "" ||
      /^\s{0,3}#{1,6}\s+/u.test(nextLine) ||
      /^\s*(export\s+)?(class|function|interface|struct|enum)\s+/u.test(
        nextLine,
      );
    if (cursor >= targetCharacters && isBoundary) flush(index + 1);
    if (cursor >= targetCharacters * 2) flush(index + 1);
  }
  flush(lines.length);
  return chunks;
}

async function extractPdf(
  path: string,
  displayPath: string,
): Promise<SourceChunk[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const bytes = new Uint8Array(await readFile(path));
  const document = await pdfjs.getDocument({
    data: bytes,
    useSystemFonts: true,
  }).promise;
  const chunks: SourceChunk[] = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/\s+/gu, " ")
      .trim();
    if (!text) continue;
    const locator = `page-${pageNumber}`;
    chunks.push({
      id: stableId(displayPath, locator),
      file: displayPath,
      locator,
      heading: `${basename(displayPath)} — page ${pageNumber}`,
      text,
    });
  }
  return chunks;
}

async function collectFiles(path: string): Promise<string[]> {
  const info = await lstat(path);
  if (info.isFile()) return [path];
  if (!info.isDirectory()) return [];

  const files: string[] = [];
  for (const entry of await readdir(path, { withFileTypes: true })) {
    if (entry.isDirectory() && IGNORED_DIRECTORIES.has(entry.name)) continue;
    const child = resolve(path, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) files.push(...(await collectFiles(child)));
    if (entry.isFile()) files.push(child);
  }
  return files;
}

export async function ingestSources(inputPath: string): Promise<SourceBundle> {
  const absoluteInput = resolve(inputPath);
  const rootInfo = await stat(absoluteInput);
  const root = rootInfo.isDirectory()
    ? await realpath(absoluteInput)
    : await realpath(resolve(absoluteInput, ".."));
  const candidates = (await collectFiles(absoluteInput)).sort();
  const files: string[] = [];
  const chunks: SourceChunk[] = [];

  for (const path of candidates) {
    const extension = extname(path).toLowerCase();
    if (!TEXT_EXTENSIONS.has(extension) && extension !== ".pdf") continue;
    const displayPath = normalizeSlash(relative(root, path) || basename(path));
    if (extension === ".pdf") {
      const pdfChunks = await extractPdf(path, displayPath);
      if (pdfChunks.length > 0) {
        files.push(displayPath);
        chunks.push(...pdfChunks);
      }
      continue;
    }
    const text = await readFile(path, "utf8");
    const fileChunks = chunkText(text, displayPath);
    if (fileChunks.length > 0) {
      files.push(displayPath);
      chunks.push(...fileChunks);
    }
  }

  if (chunks.length === 0) {
    throw new Error(
      `No supported source material found at ${absoluteInput}. ` +
        "Use Markdown, text, PDF, JSON, YAML, TOML, CSV, or source-code files.",
    );
  }

  return {
    createdAt: new Date().toISOString(),
    root: normalizeSlash(root),
    files,
    chunks,
  };
}
