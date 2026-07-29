import React from "react";
import {
  AbsoluteFill,
  Html5Audio,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { LectureBeat, RenderProps } from "../domain";
import {
  beatSeconds,
  flattenBeats,
  formatClock,
  splitCaption,
} from "../timing";
import { colors, font } from "./theme";
import { VisualStage } from "./Visuals";

function AmbientBackground({
  motion,
}: {
  motion: LectureBeat["visual"]["ambientMotion"];
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (motion === "none") return null;
  const drift = (frame / fps) * 9;
  const common: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
    overflow: "hidden",
    opacity: 0.22,
  };

  if (motion === "memory") {
    return (
      <div style={common}>
        {Array.from({ length: 18 }, (_, index) => (
          <div
            key={index}
            style={{
              position: "absolute",
              width: 72 + (index % 4) * 18,
              height: 26,
              left: `${((index * 13 + drift) % 110) - 5}%`,
              top: `${12 + (index % 7) * 13}%`,
              border: `1px solid ${colors.amber}`,
              transform: `translateX(${Math.sin(frame / 45 + index) * 14}px)`,
            }}
          />
        ))}
      </div>
    );
  }
  if (motion === "network") {
    return (
      <svg style={common} viewBox="0 0 1920 1080">
        {Array.from({ length: 8 }, (_, index) => (
          <g key={index}>
            <line
              x1={120 + index * 220}
              y1={180 + (index % 3) * 260}
              x2={360 + index * 190}
              y2={340 + ((index + 1) % 3) * 230}
              stroke={colors.blue}
              strokeWidth={2}
            />
            <circle
              cx={120 + index * 220}
              cy={180 + (index % 3) * 260}
              r={8 + Math.sin(frame / 18 + index) * 3}
              fill={colors.blue}
            />
          </g>
        ))}
      </svg>
    );
  }
  if (motion === "terrain") {
    return (
      <div
        style={{
          ...common,
          backgroundImage:
            "repeating-radial-gradient(ellipse at 55% 120%, transparent 0 42px, rgba(233,184,114,0.38) 44px 46px, transparent 48px 78px)",
          backgroundPosition: `${drift * 0.35}px ${drift * 0.18}px`,
          transform: `scale(${1.02 + Math.sin(frame / 90) * 0.012})`,
        }}
      />
    );
  }
  if (motion === "code") {
    return (
      <div style={common}>
        <div
          style={{
            position: "absolute",
            top: "12%",
            bottom: "12%",
            left: `${8 + ((drift * 0.45) % 76)}%`,
            width: 2,
            background: colors.amber,
            opacity: 0.65,
          }}
        />
      </div>
    );
  }
  return (
    <div
      style={{
        ...common,
        backgroundImage:
          motion === "particles"
            ? "radial-gradient(circle, rgba(134,184,216,0.8) 1px, transparent 2px)"
            : "linear-gradient(rgba(233,184,114,0.24) 1px, transparent 1px), linear-gradient(90deg, rgba(233,184,114,0.24) 1px, transparent 1px)",
        backgroundSize: motion === "particles" ? "74px 74px" : "92px 92px",
        backgroundPosition: `${drift}px ${drift * 0.55}px`,
        transform: `rotate(${Math.sin(frame / 160) * 0.12}deg) scale(1.04)`,
      }}
    />
  );
}

function NoteBreak({
  beat,
  durationFrames,
}: {
  beat: LectureBeat;
  durationFrames: number;
}) {
  const frame = useCurrentFrame();
  const progress = frame / Math.max(1, durationFrames - 1);
  const answerOpacity = interpolate(progress, [0.54, 0.62], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        height: "100%",
        background: "#eee9d8",
        color: "#202522",
        border: "2px solid #b9af94",
        boxShadow: "0 22px 70px rgba(0,0,0,0.35)",
        padding: "52px 72px",
        display: "grid",
        gridTemplateColumns: "1.15fr 0.85fr",
        gap: 64,
        backgroundImage:
          "linear-gradient(rgba(74,111,132,0.13) 1px, transparent 1px)",
        backgroundSize: "100% 42px",
      }}
    >
      <div>
        <div
          style={{
            fontFamily: font.display,
            fontSize: 50,
            marginBottom: 30,
            color: "#26312c",
          }}
        >
          What your notes should look like
        </div>
        <div
          style={{
            fontFamily: font.display,
            fontStyle: "italic",
            fontSize: 38,
            lineHeight: 1.3,
            color: "#72522f",
            marginBottom: 30,
          }}
        >
          {beat.visual.statement}
        </div>
        {beat.visual.items.slice(0, 4).map((item, index) => (
          <div
            key={`${item}-${index}`}
            style={{
              fontSize: 29,
              lineHeight: 1.45,
              padding: "10px 0",
              fontFamily: font.mono,
            }}
          >
            {index + 1}. {item}
          </div>
        ))}
      </div>
      <div
        style={{
          borderLeft: "3px solid #b9af94",
          paddingLeft: 50,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            textTransform: "uppercase",
            letterSpacing: 3,
            fontSize: 17,
            color: "#756b58",
            marginBottom: 18,
          }}
        >
          Before we continue
        </div>
        <div
          style={{
            fontFamily: font.display,
            fontSize: 38,
            lineHeight: 1.3,
            marginBottom: 30,
          }}
        >
          {beat.retrievalQuestion}
        </div>
        <div
          style={{
            opacity: answerOpacity,
            fontSize: 26,
            lineHeight: 1.4,
            color: "#72522f",
            borderTop: "1px solid #b9af94",
            paddingTop: 24,
          }}
        >
          {beat.retrievalAnswer}
        </div>
        <div
          style={{
            marginTop: 40,
            fontSize: 22,
            color: "#53645c",
            lineHeight: 1.35,
          }}
        >
          Next → {beat.nextBridge}
        </div>
      </div>
    </div>
  );
}

function Beat({
  beat,
  chapterTitle,
  lectureTitle,
  startSeconds,
  totalSeconds,
  showCaptions,
  memoryTrail,
  roadmap,
  durationFrames,
}: {
  beat: LectureBeat;
  chapterTitle: string;
  lectureTitle: string;
  startSeconds: number;
  totalSeconds: number;
  showCaptions: boolean;
  memoryTrail: string[];
  roadmap: string[];
  durationFrames: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = frame / Math.max(1, durationFrames - 1);
  const caption = splitCaption(beat.narration, progress);
  const noteOpacity = interpolate(progress, [0.72, 0.84], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const currentSeconds = startSeconds + frame / fps;
  const globalProgress = currentSeconds / Math.max(1, totalSeconds);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.canvas,
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.018) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.018) 1px, transparent 1px)",
        backgroundSize: "42px 42px",
        color: colors.text,
        fontFamily: font.body,
        padding: "48px 64px 42px",
      }}
    >
      <AmbientBackground motion={beat.visual.ambientMotion} />
      {beat.audioPath ? <Html5Audio src={staticFile(beat.audioPath)} /> : null}

      <div
        style={{
          height: 74,
          display: "grid",
          gridTemplateColumns: "1fr auto",
          alignItems: "start",
        }}
      >
        <div>
          <div
            style={{
              color: colors.amber,
              fontFamily: font.mono,
              fontSize: 16,
              letterSpacing: 3,
              textTransform: "uppercase",
              marginBottom: 10,
            }}
          >
            {chapterTitle}
          </div>
          <div
            style={{
              color: colors.text,
              fontFamily: font.display,
              fontSize: 38,
              lineHeight: 1,
            }}
          >
            {beat.visual.title}
          </div>
        </div>
        <div
          style={{
            color: colors.faint,
            fontFamily: font.mono,
            fontSize: 18,
            textAlign: "right",
          }}
        >
          <div>{lectureTitle}</div>
          <div style={{ marginTop: 10 }}>
            {formatClock(currentSeconds)} / {formatClock(totalSeconds)}
          </div>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          margin: "34px 0 26px",
          minHeight: 0,
          position: "relative",
        }}
      >
        {beat.mode === "recap" ? (
          <NoteBreak beat={beat} durationFrames={durationFrames} />
        ) : (
          <VisualStage visual={beat.visual} durationFrames={durationFrames} />
        )}
        {beat.mode !== "recap" && memoryTrail.length > 0 ? (
          <div
            style={{
              position: "absolute",
              right: 22,
              top: 20,
              width: 310,
              padding: "16px 18px",
              background: "rgba(10,13,15,0.82)",
              border: `1px solid ${colors.borderSoft}`,
              color: colors.faint,
              fontFamily: font.mono,
              fontSize: 13,
              lineHeight: 1.38,
            }}
          >
            <div style={{ color: colors.amber, marginBottom: 8 }}>
              BOARD MEMORY
            </div>
            {memoryTrail.map((item, index) => (
              <div key={`${item}-${index}`}>↳ {item}</div>
            ))}
          </div>
        ) : null}
      </div>

      <div style={{ height: 154, position: "relative" }}>
        {showCaptions ? (
          <div
            style={{
              position: "absolute",
              left: 60,
              right: 60,
              bottom: 48,
              color: colors.text,
              fontSize: 30,
              lineHeight: 1.34,
              textAlign: "center",
              textShadow: "0 2px 8px #000",
            }}
          >
            {caption}
          </div>
        ) : null}
        {beat.noteCue ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              bottom: 0,
              opacity: noteOpacity,
              color: colors.amber,
              fontFamily: font.mono,
              fontSize: 17,
              letterSpacing: 0.2,
            }}
          >
            NOTE → {beat.noteCue}
          </div>
        ) : null}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 3,
            background: colors.borderSoft,
          }}
        >
          <div
            style={{
              width: `${Math.min(100, globalProgress * 100)}%`,
              height: "100%",
              background: colors.amber,
            }}
          />
        </div>
        <div
          style={{
            position: "absolute",
            right: 0,
            bottom: 15,
            color: colors.faint,
            fontFamily: font.mono,
            fontSize: 14,
          }}
        >
          {beat.sourceRefs.join(" · ")}
        </div>
        <div
          style={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            bottom: 13,
            display: "flex",
            gap: 12,
            color: colors.faint,
            fontFamily: font.mono,
            fontSize: 12,
          }}
        >
          {roadmap.map((chapter) => (
            <span
              key={chapter}
              style={{
                color: chapter === chapterTitle ? colors.amber : colors.faint,
              }}
            >
              {chapter}
            </span>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
}

export const Lecture: React.FC<RenderProps> = ({ plan, fps, showCaptions }) => {
  const beats = flattenBeats(plan);
  const totalSeconds = beats.reduce(
    (total, beat) => total + beatSeconds(beat),
    0,
  );
  let cursorFrames = 0;
  const roadmap = plan.chapters.map((chapter) => chapter.title);
  const memoryTrail: string[] = [];

  return (
    <AbsoluteFill>
      {beats.map((beat) => {
        const durationInFrames = Math.ceil(beatSeconds(beat) * fps);
        const from = cursorFrames;
        cursorFrames += durationInFrames;
        const priorTrail = [...memoryTrail].slice(-3);
        if (beat.noteCue && beat.mode !== "recap")
          memoryTrail.push(beat.noteCue);
        return (
          <Sequence
            key={beat.id}
            from={from}
            durationInFrames={durationInFrames}
            name={beat.visual.title}
          >
            <Beat
              beat={beat}
              chapterTitle={beat.chapterTitle}
              lectureTitle={plan.title}
              startSeconds={beat.startSeconds}
              totalSeconds={totalSeconds}
              showCaptions={showCaptions}
              memoryTrail={priorTrail}
              roadmap={roadmap}
              durationFrames={durationInFrames}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
