import type { LecturePlan, SourceBundle, Visual } from "./domain";
import { EMPTY_VISUAL } from "./domain";

function visual(value: Partial<Visual>): Visual {
  return { ...EMPTY_VISUAL, ...value };
}

export function createDemoPlan(sources: SourceBundle): LecturePlan {
  const reference = sources.chunks[0]?.id ?? "";
  const secondary = sources.chunks[1]?.id ?? reference;
  return {
    title: "The Impossible Globe",
    subtitle: "How a memory limit quietly invents terrain level of detail",
    audience: "Programmers who know vectors and basic graphics",
    targetMinutes: 2.23,
    learningObjectives: [
      "Derive why uniform high-resolution terrain is physically impractical.",
      "Explain level of detail as a bounded-error working-set problem.",
      "Connect screen-space error to an implementation decision.",
    ],
    glossary: [
      {
        term: "screen-space error",
        definition:
          "The projected size, in pixels, of an approximation error seen by the camera.",
        sourceRefs: [secondary],
      },
    ],
    bibliography: sources.files.map((file) => ({
      label: file,
      sourceRef: file,
    })),
    chapters: [
      {
        id: "the-impossible-globe",
        title: "The impossible globe",
        summary:
          "Begin with the brute-force representation and let arithmetic force the architecture.",
        beats: [
          {
            id: "one-meter-earth",
            mode: "teach",
            durationSeconds: 15,
            narration:
              "Suppose we want the Earth at one-meter spacing. That sounds modest until arithmetic arrives with a crowbar. Five hundred and ten trillion samples, before normals, materials, climate, or anything that makes the world interesting.",
            visual: visual({
              kind: "concept",
              title: "Start with the impossible version",
              statement: "Store every square metre at full detail.",
              items: [
                "Earth surface ≈ 510 × 10¹² m²",
                "One sample per m²",
                "Uniform resolution everywhere",
              ],
            }),
            sourceRefs: [reference],
            noteCue:
              "Architecture begins when the brute-force representation exceeds the machine.",
            retrievalQuestion: "",
            retrievalAnswer: "",
            nextBridge: "",
            audioPath: "",
          },
          {
            id: "storage-derivation",
            mode: "teach",
            durationSeconds: 18,
            narration:
              "At four bytes per height, height alone costs about two petabytes. The interesting point is not the exact number. It is that compression cannot rescue the premise. We are storing exquisite detail where no camera can possibly observe it.",
            visual: visual({
              kind: "derivation",
              title: "Let the units embarrass us",
              statement: "Uniform detail pays for invisible information.",
              equation:
                "510\\times10^{12}\\;\\mathrm{samples}\\times4\\;\\mathrm{bytes}",
              derivation: [
                "N \\approx 5.10\\times10^{14}",
                "M = 4N\\;\\mathrm{bytes}",
                "M \\approx 2.04\\times10^{15}\\;\\mathrm{bytes}",
                "M \\approx 2\\;\\mathrm{PB}",
              ],
            }),
            sourceRefs: [reference],
            noteCue:
              "Compression changes a constant; visibility changes the scaling law.",
            retrievalQuestion: "",
            retrievalAnswer: "",
            nextBridge: "",
            audioPath: "",
          },
          {
            id: "bounded-working-set",
            mode: "teach",
            durationSeconds: 18,
            narration:
              "So reverse the question. Do not ask how to store the planet. Ask which approximations can influence this image. Nearby terrain earns fine tiles. Distant terrain gets coarse tiles. The renderer maintains a bounded working set, not a miniature universe.",
            visual: visual({
              kind: "diagram",
              title: "The camera buys detail selectively",
              statement: "Resolution follows projected importance.",
              nodes: [
                {
                  id: "camera",
                  label: "camera",
                  x: 0.12,
                  y: 0.5,
                  emphasis: true,
                },
                {
                  id: "near",
                  label: "fine tiles",
                  x: 0.42,
                  y: 0.28,
                  emphasis: true,
                },
                {
                  id: "mid",
                  label: "medium tiles",
                  x: 0.66,
                  y: 0.5,
                  emphasis: false,
                },
                {
                  id: "far",
                  label: "coarse tiles",
                  x: 0.88,
                  y: 0.72,
                  emphasis: false,
                },
              ],
              edges: [
                { from: "camera", to: "near", label: "large on screen" },
                { from: "near", to: "mid", label: "merge" },
                { from: "mid", to: "far", label: "merge again" },
              ],
              ambientMotion: "terrain",
            }),
            sourceRefs: [secondary],
            noteCue:
              "LOD is a policy for spending finite detail where it changes the image.",
            retrievalQuestion: "",
            retrievalAnswer: "",
            nextBridge: "",
            audioPath: "",
          },
          {
            id: "screen-space-error",
            mode: "teach",
            durationSeconds: 20,
            narration:
              "A useful policy measures geometric error after projection. Error grows with the tile's world-space deviation and the focal scale, then shrinks with distance. Split when that projected error crosses a pixel threshold. One equation connects approximation, camera, and budget.",
            visual: visual({
              kind: "equation",
              title: "Judge error where the viewer sees it",
              statement: "Split only when approximation becomes visible.",
              equation: "\\varepsilon_{px}\\approx\\frac{e_w\\,f}{d}",
              items: [
                "e_w — world-space geometric error",
                "f — focal scale in pixels",
                "d — camera distance",
                "split when εₚₓ > threshold",
              ],
            }),
            sourceRefs: [secondary],
            noteCue:
              "Screen-space error converts geometric approximation into a camera-relative pixel budget.",
            retrievalQuestion: "",
            retrievalAnswer: "",
            nextBridge: "",
            audioPath: "",
          },
          {
            id: "implementation-rule",
            mode: "teach",
            durationSeconds: 18.5,
            narration:
              "And there is the engine rule. Estimate projected error, split above the threshold, merge below it, and add hysteresis so the boundary does not chatter. We did not begin with a quadtree. We began with an impossible bill and derived one.",
            visual: visual({
              kind: "code",
              title: "The policy becomes four lines",
              statement: "The data structure serves the error rule.",
              language: "typescript",
              code: `const errorPx = worldError * focalPx / distance;
if (errorPx > splitThreshold) split(tile);
if (errorPx < mergeThreshold) merge(tile);
// splitThreshold > mergeThreshold prevents chatter`,
              highlightLines: [1, 2, 3],
              ambientMotion: "code",
            }),
            sourceRefs: [secondary],
            noteCue:
              "Choose the error metric first; choose the hierarchy that can enforce it second.",
            retrievalQuestion: "",
            retrievalAnswer: "",
            nextBridge: "",
            audioPath: "",
          },
          {
            id: "recap-and-pause",
            mode: "recap",
            durationSeconds: 37.5,
            narration:
              "Let's pause. Your notes should contain three things: the two-petabyte contradiction, level of detail as a camera-relative budget, and screen-space error as world error times focal scale divided by distance. Before we continue, ask yourself: what actually forced us to invent the hierarchy? It was not fashion. It was the fact that uniform detail spends memory on information the image cannot reveal. Pause here if you want to copy the board. Next, we would ask how those tiles enter and leave memory without stalling the frame.",
            visual: visual({
              kind: "concept",
              title: "What your notes should look like",
              statement: "Representation follows visible error.",
              items: [
                "Uniform 1 m height data ≈ 2 PB",
                "LOD spends detail where projection can reveal it",
                "εₚₓ ≈ e_w f / d; split above a pixel threshold",
              ],
              ambientMotion: "none",
              changeEverySeconds: 15,
            }),
            sourceRefs: [reference, secondary],
            noteCue:
              "Write the contradiction, the LOD definition, and the screen-space error equation.",
            retrievalQuestion:
              "What forced the hierarchy to exist in the first place?",
            retrievalAnswer:
              "Uniform detail spends finite memory on information the camera cannot reveal.",
            nextBridge: "Streaming tiles without stalling the render thread.",
            audioPath: "",
          },
        ],
      },
    ],
  };
}
