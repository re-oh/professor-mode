import { describe, expect, test } from "bun:test";
import { chunkText } from "../src/ingest";

describe("chunkText", () => {
  test("preserves line locators and deterministic ids", () => {
    const text = [
      "# First",
      "",
      "A".repeat(80),
      "",
      "## Second",
      "",
      "B".repeat(80),
    ].join("\n");
    const first = chunkText(text, "notes.md", 50);
    const second = chunkText(text, "notes.md", 50);

    expect(first.length).toBeGreaterThanOrEqual(2);
    expect(first[0]?.locator).toStartWith("L1-");
    expect(first.map((chunk) => chunk.id)).toEqual(
      second.map((chunk) => chunk.id),
    );
    expect(first.every((chunk) => chunk.file === "notes.md")).toBe(true);
  });
});
