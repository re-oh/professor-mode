import { describe, expect, test } from "bun:test";
import { createDemoPlan } from "../src/demo-plan";
import type { SourceBundle } from "../src/domain";
import { validateLecture } from "../src/validate";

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

describe("lecture validation", () => {
  test("accepts the reviewed demo contract", () => {
    const report = validateLecture(createDemoPlan(sources), sources);
    expect(report.errors).toEqual([]);
  });

  test("rejects unknown citations and moving recap backgrounds", () => {
    const plan = createDemoPlan(sources);
    const recap = plan.chapters[0]?.beats.at(-1);
    if (!recap) throw new Error("Demo recap missing");
    recap.sourceRefs = ["missing"];
    recap.visual.ambientMotion = "particles";

    const report = validateLecture(plan, sources);
    expect(
      report.errors.some((error) => error.includes("unknown source")),
    ).toBe(true);
    expect(
      report.errors.some((error) => error.includes("must become still")),
    ).toBe(true);
  });
});
