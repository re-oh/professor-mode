import { describe, expect, test } from "bun:test";
import { createDemoPlan } from "../src/demo-plan";
import type { SourceBundle } from "../src/domain";
import {
  estimateNarrationSeconds,
  planDurationSeconds,
  splitCaption,
} from "../src/timing";

const sources: SourceBundle = {
  createdAt: "2026-01-01T00:00:00.000Z",
  root: "examples",
  files: ["terrain-lod.md"],
  chunks: [
    {
      id: "src-one",
      file: "terrain-lod.md",
      locator: "L1-L20",
      heading: "Terrain",
      text: "Terrain source.",
    },
    {
      id: "src-two",
      file: "terrain-lod.md",
      locator: "L21-L40",
      heading: "Error",
      text: "Error source.",
    },
  ],
};

describe("timing", () => {
  test("never underestimates the declared beat runtime", () => {
    const plan = createDemoPlan(sources);
    const declared = plan.chapters
      .flatMap((chapter) => chapter.beats)
      .reduce((total, beat) => total + beat.durationSeconds, 0);
    expect(planDurationSeconds(plan)).toBeGreaterThanOrEqual(declared);
  });

  test("caption selection advances with progress", () => {
    const text = "First sentence. Second sentence. Third sentence.";
    expect(splitCaption(text, 0)).toBe("First sentence.");
    expect(splitCaption(text, 0.5)).toBe("Second sentence.");
    expect(splitCaption(text, 0.99)).toBe("Third sentence.");
  });

  test("speech estimates include a minimum staging window", () => {
    expect(estimateNarrationSeconds("Brief.")).toBeGreaterThanOrEqual(3);
  });
});
