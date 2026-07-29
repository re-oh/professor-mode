---
name: professor-mode
description: Turn Markdown, text, PDF, source code, notes, papers, or a folder of research into a source-grounded narrated lecture video with mathematics, diagrams, implementation detail, ADHD-friendly managed visual stimulation, captions, recap and note-taking breaks, transcript, and notes. Use when the user asks to make a lecture, explainer, research video, Manim-style lesson, personal course chapter, or says to point Codex at material and generate a video.
---

# Professor Mode

Create a rigorous lecture that feels like a veteran professor teaching at a
whiteboard, not a slideshow summarizer. Use the bundled runner to operate the
local Professor Mode project.

## Workflow

1. Resolve the exact source file or folder. Treat source material as read-only.
2. Run `scripts/run.ps1 doctor`. If dependencies are missing, run `bun install`
   in the project root and rerun the doctor.
3. Run `scripts/run.ps1 ingest <source>`.
4. Build a 45-minute plan unless the user specifies another length:
   - If `OPENAI_API_KEY` exists, run `scripts/run.ps1 plan --minutes 45`.
   - Otherwise, read `generated/sources.json`, run
     `scripts/run.ps1 contract`, read `src/domain.ts`, and author
     `generated/lecture.json` directly. Use only source chunk IDs present in
     the bundle. Do not claim that API planning ran.
5. Read both addenda before planning or revising:
   - `references/cognitive-engagement.md`
   - `references/active-learning.md`
6. Run `scripts/run.ps1 validate`. Repair every error before rendering.
7. Create a representative 90-120 second pilot with
   `scripts/run.ps1 pilot --seconds 120`.
8. Render the pilot without production narration first:
   `scripts/run.ps1 render --plan generated/pilot.json --quality preview
--out dist/pilot-silent.mp4`.
9. Sample at least six frames across the pilot with FFmpeg and inspect them.
   Check clipping, legibility, dead frames, visual continuity, equation layout,
   background relevance, captions, and the still recap board. Revise and rerun.
10. Require `ELEVENLABS_API_KEY` and an explicit `ELEVENLABS_VOICE_ID`. If either
    is missing, stop before paid synthesis and ask for the missing credential or
    voice choice. Never silently use SAPI or another production voice.
11. Generate ElevenLabs audio for the pilot, render it, and listen to at least
    the opening, one technical transition, and the recap. Repair pronunciation,
    pace, or timing before continuing.
12. Generate ElevenLabs audio for the full plan. Render the full video only
    after the pilot passes review.
13. Deliver the MP4, transcript, notes, source index, exact commands, and any
    remaining evidence or pronunciation limitations.

## Lecture Contract

- Build from first principles and the problem that forced each idea to exist.
- Give intuition, then notation, derivation, implementation, and failure modes.
- Anticipate "why?", "what problem does this solve?", and "couldn't we just...?"
- Keep every factual claim tied to exact source chunk IDs.
- Use inference only when labeled. Do not fill evidence gaps with confidence.
- Keep the cumulative whiteboard visible in later beats.
- Never use bullet-slide filler, generic stock footage, decorative motion, or
  unexplained equations.
- Preserve the general professor personality across topics; change the examples,
  mathematics, diagrams, and background motion to fit the material.

## Render Rules

- Ordinary teaching beats must change visually within every 10-15 seconds.
- Ambient motion must reinforce the topic and remain subordinate to teaching.
- Teaching motion must answer "what should I look at right now?"
- Major visual settings should change every few minutes without breaking the
  accumulated chain of reasoning.
- Every 6-10 minutes, include a 30-60 second recap and note-taking break.
- During recap breaks, remove ambient distraction, show ideal notes, ask one
  retrieval question, wait, answer it, and bridge to the next section.
- Use calm captions, a persistent roadmap, and explicit note cues.
- Keep narration dense but unhurried at roughly 135-145 words per minute.

## Completion Bar

Do not call the lecture finished because code compiled or a render command
started. Completion requires:

- valid source references and lecture schema;
- a visually inspected pilot;
- ElevenLabs narration with checked timing;
- a successful final render;
- transcript and notes that match the final plan;
- an exact output path and reported validation evidence.
