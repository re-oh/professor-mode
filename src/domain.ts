import { z } from "zod";

export const SourceChunkSchema = z.object({
  id: z.string(),
  file: z.string(),
  locator: z.string(),
  heading: z.string(),
  text: z.string(),
});

export const SourceBundleSchema = z.object({
  createdAt: z.string(),
  root: z.string(),
  files: z.array(z.string()),
  chunks: z.array(SourceChunkSchema),
});

export const DiagramNodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  emphasis: z.boolean(),
});

export const DiagramEdgeSchema = z.object({
  from: z.string(),
  to: z.string(),
  label: z.string(),
});

export const VisualSchema = z.object({
  kind: z.enum([
    "concept",
    "equation",
    "derivation",
    "diagram",
    "code",
    "comparison",
    "timeline",
  ]),
  title: z.string(),
  statement: z.string(),
  items: z.array(z.string()),
  equation: z.string(),
  derivation: z.array(z.string()),
  code: z.string(),
  language: z.string(),
  highlightLines: z.array(z.number().int().positive()),
  nodes: z.array(DiagramNodeSchema),
  edges: z.array(DiagramEdgeSchema),
  ambientMotion: z.enum([
    "none",
    "terrain",
    "memory",
    "network",
    "math",
    "code",
    "particles",
  ]),
  changeEverySeconds: z.number().min(2).max(15),
});

export const LectureBeatSchema = z.object({
  id: z.string(),
  mode: z.enum(["teach", "recap", "challenge", "reset"]),
  durationSeconds: z.number().positive(),
  narration: z.string().min(1),
  visual: VisualSchema,
  sourceRefs: z.array(z.string()),
  noteCue: z.string(),
  retrievalQuestion: z.string(),
  retrievalAnswer: z.string(),
  nextBridge: z.string(),
  audioPath: z.string(),
});

export const LectureChapterSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  beats: z.array(LectureBeatSchema).min(1),
});

export const LecturePlanSchema = z.object({
  title: z.string(),
  subtitle: z.string(),
  audience: z.string(),
  targetMinutes: z.number().positive(),
  learningObjectives: z.array(z.string()),
  glossary: z.array(
    z.object({
      term: z.string(),
      definition: z.string(),
      sourceRefs: z.array(z.string()),
    }),
  ),
  bibliography: z.array(
    z.object({
      label: z.string(),
      sourceRef: z.string(),
    }),
  ),
  chapters: z.array(LectureChapterSchema).min(1),
});

export const RenderPropsSchema = z.object({
  plan: LecturePlanSchema,
  fps: z.number().int().positive(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  showCaptions: z.boolean(),
});

export type SourceChunk = z.infer<typeof SourceChunkSchema>;
export type SourceBundle = z.infer<typeof SourceBundleSchema>;
export type Visual = z.infer<typeof VisualSchema>;
export type LectureBeat = z.infer<typeof LectureBeatSchema>;
export type LectureChapter = z.infer<typeof LectureChapterSchema>;
export type LecturePlan = z.infer<typeof LecturePlanSchema>;
export type RenderProps = z.infer<typeof RenderPropsSchema>;

export const EMPTY_VISUAL: Visual = {
  kind: "concept",
  title: "",
  statement: "",
  items: [],
  equation: "",
  derivation: [],
  code: "",
  language: "",
  highlightLines: [],
  nodes: [],
  edges: [],
  ambientMotion: "math",
  changeEverySeconds: 8,
};
