# Professor Mode

Professor Mode turns research material into a dense, source-grounded lecture
video: complete narration, mathematical derivations, diagrams, code, captions,
recap breaks, a transcript, and a note-taking guide.

The intended voice is a veteran professor who respects the audience, derives
ideas from first principles, anticipates objections, and makes difficult
material enjoyable without diluting it.

## What makes it different

- **Source ledger:** every factual beat retains exact file, line, or PDF page
  references.
- **Real lecture structure:** intuition, mathematics, implementation, history,
  failure modes, and active-recall questions form one argument.
- **Managed visual stimulation:** something explanatory changes every 10–15
  seconds, while ambient motion stays tied to the topic.
- **A whiteboard that accumulates:** earlier conclusions remain visible as later
  ideas build on them.
- **Note-taking breaks:** every 6–10 minutes the lecture pauses for a still,
  30–60 second recap showing what the viewer should write.
- **Production narration:** ElevenLabs is the default and required voice
  provider for finished videos.
- **Data-driven video:** Remotion renders the same validated plan into previews
  and final H.264 MP4s.

## Requirements

- Bun
- Node.js 20 or newer
- FFmpeg and FFprobe
- `OPENAI_API_KEY` for automatic API planning
- `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` for production narration

Windows SAPI exists only as an explicit offline diagnostic fallback. It is never
selected silently for a finished lecture.

## Setup

```powershell
bun install
bun run doctor
```

Set credentials in your shell or a local `.env` copied from `.env.example`.
Never commit keys.

List the voices available to your ElevenLabs account:

```powershell
$env:ELEVENLABS_API_KEY = "..."
bun run professor voices
```

Then set the chosen ID:

```powershell
$env:ELEVENLABS_VOICE_ID = "..."
```

## One-command build

```powershell
bun run professor make C:\path\to\research --minutes 45 --topic "Terrain streaming"
```

Supported inputs include Markdown, text, PDF, JSON, YAML, TOML, CSV, and common
source-code formats. A folder is scanned recursively while build outputs,
dependencies, virtual environments, and Git metadata are ignored.

The one-command path performs ingestion, planning, validation, ElevenLabs
narration, companion-document generation, and final rendering. For serious
material, use the review loop below.

## Recommended review loop

```powershell
bun run professor ingest C:\path\to\research
bun run professor plan --minutes 45 --topic "Terrain streaming"
bun run professor validate
bun run professor pilot --seconds 120
bun run professor render --plan generated\pilot.json --quality preview --out dist\pilot.mp4
```

Inspect sampled pilot frames and listen to the narration before spending time on
the full render:

```powershell
bun run professor voice --plan generated\pilot.json
bun run professor render --plan generated\pilot.json --quality preview --out dist\pilot-narrated.mp4
bun run professor voice --plan generated\lecture.json
bun run professor render --quality final --out dist\lecture.mp4
```

Generated media and intermediate plans are intentionally excluded from Git.

## Outputs

```text
generated/
  sources.json       normalized source chunks and citations
  lecture.json       validated lecture plan
  pilot.json         representative review slice
  transcript.md      complete narration with timestamps and sources
  notes.md           objectives, note cues, glossary, and source index

dist/
  pilot.mp4
  lecture.mp4
```

## Codex skill

The reusable skill is in `skill/professor-mode`. Install that folder in your
Codex skills directory and set `PROFESSOR_MODE_HOME` if the repository is not at
`~/.codex/tools/professor-mode`.

Example:

```text
Use $professor-mode on C:\path\to\material and make a 45-minute lecture about
the mathematical and implementation trade-offs.
```

The skill enforces a silent pilot, visual inspection, ElevenLabs audio review,
and a final render instead of treating a successful build as a finished lecture.

## Privacy and cost

Automatic planning sends normalized source text to the configured planning
provider. Narration sends the final script to ElevenLabs. Both calls may incur
usage charges. Review your source material and provider settings before using
private or sensitive documents.
