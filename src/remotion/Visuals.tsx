import katex from "katex";
import React from "react";
import {
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Visual } from "../domain";
import { colors, font, panelStyle } from "./theme";

function revealStyle(index: number, progress: number): React.CSSProperties {
  const start = 0.12 + index * 0.1;
  const value = interpolate(progress, [start, start + 0.12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  return {
    opacity: value,
    transform: `translateY(${(1 - value) * 22}px)`,
  };
}

function MathBlock({
  source,
  large = false,
}: {
  source: string;
  large?: boolean;
}) {
  const html = katex.renderToString(source || "\\text{No equation supplied}", {
    throwOnError: false,
    displayMode: true,
    strict: false,
  });
  return (
    <div
      style={{
        color: colors.chalk,
        fontSize: large ? 58 : 40,
        width: "100%",
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function ConceptVisual({
  visual,
  progress,
}: {
  visual: Visual;
  progress: number;
}) {
  return (
    <div
      style={{
        ...panelStyle,
        height: "100%",
        padding: "72px 82px",
        display: "grid",
        gridTemplateColumns: "1.15fr 0.85fr",
        gap: 70,
        alignItems: "center",
      }}
    >
      <div>
        <div
          style={{
            color: colors.amber,
            fontFamily: font.display,
            fontSize: 72,
            lineHeight: 1.08,
            marginBottom: 32,
          }}
        >
          {visual.statement}
        </div>
        <div
          style={{
            width: 120,
            height: 4,
            background: colors.amber,
            opacity: 0.7,
          }}
        />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {visual.items.map((item, index) => (
          <div
            key={`${item}-${index}`}
            style={{
              ...revealStyle(index, progress),
              borderLeft: `3px solid ${index === 0 ? colors.amber : colors.border}`,
              padding: "14px 0 14px 26px",
              color: colors.text,
              fontSize: 34,
              lineHeight: 1.3,
            }}
          >
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

function EquationVisual({
  visual,
  progress,
}: {
  visual: Visual;
  progress: number;
}) {
  return (
    <div
      style={{
        ...panelStyle,
        height: "100%",
        padding: "60px 84px",
        display: "grid",
        gridTemplateRows: "1fr auto",
        gap: 36,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          background: "#0d1214",
          border: `1px solid ${colors.borderSoft}`,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(circle at 50% 50%, rgba(233,184,114,0.08), transparent 58%)",
          }}
        />
        <div style={{ opacity: interpolate(progress, [0.05, 0.25], [0, 1]) }}>
          <MathBlock source={visual.equation} large />
        </div>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${Math.min(4, Math.max(1, visual.items.length))}, 1fr)`,
          gap: 18,
        }}
      >
        {visual.items.map((item, index) => (
          <div
            key={`${item}-${index}`}
            style={{
              ...revealStyle(index, progress),
              padding: "18px 20px",
              borderTop: `2px solid ${index === 0 ? colors.amber : colors.border}`,
              color: colors.muted,
              fontFamily: font.mono,
              fontSize: 22,
              lineHeight: 1.35,
            }}
          >
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

function DerivationVisual({
  visual,
  progress,
}: {
  visual: Visual;
  progress: number;
}) {
  return (
    <div
      style={{
        ...panelStyle,
        height: "100%",
        padding: "56px 84px",
        display: "grid",
        gridTemplateColumns: "0.78fr 1.22fr",
        gap: 56,
      }}
    >
      <div
        style={{
          borderRight: `1px solid ${colors.border}`,
          paddingRight: 52,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            color: colors.muted,
            fontSize: 23,
            textTransform: "uppercase",
            letterSpacing: 4,
            marginBottom: 28,
          }}
        >
          Begin here
        </div>
        <MathBlock source={visual.equation} />
        <div
          style={{
            color: colors.amber,
            fontFamily: font.display,
            fontStyle: "italic",
            fontSize: 34,
            lineHeight: 1.3,
            marginTop: 38,
          }}
        >
          {visual.statement}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 12,
        }}
      >
        {visual.derivation.map((step, index) => (
          <div
            key={`${step}-${index}`}
            style={{
              ...revealStyle(index, progress),
              display: "grid",
              gridTemplateColumns: "56px 1fr",
              alignItems: "center",
              minHeight: 86,
              borderBottom: `1px solid ${colors.borderSoft}`,
            }}
          >
            <div
              style={{
                color: colors.amber,
                fontFamily: font.mono,
                fontSize: 20,
              }}
            >
              {String(index + 1).padStart(2, "0")}
            </div>
            <MathBlock source={step} />
          </div>
        ))}
      </div>
    </div>
  );
}

function DiagramVisual({
  visual,
  progress,
}: {
  visual: Visual;
  progress: number;
}) {
  const nodes = new Map(visual.nodes.map((node) => [node.id, node]));
  return (
    <div
      style={{
        ...panelStyle,
        height: "100%",
        padding: "34px 46px",
        position: "relative",
      }}
    >
      <svg viewBox="0 0 1000 500" width="100%" height="100%">
        <defs>
          <marker
            id="arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill={colors.faint} />
          </marker>
        </defs>
        {visual.edges.map((edge, index) => {
          const from = nodes.get(edge.from);
          const to = nodes.get(edge.to);
          if (!from || !to) return null;
          const opacity = interpolate(
            progress,
            [0.12 + index * 0.1, 0.27 + index * 0.1],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
          );
          const x1 = from.x * 900 + 50;
          const y1 = from.y * 400 + 50;
          const x2 = to.x * 900 + 50;
          const y2 = to.y * 400 + 50;
          return (
            <g key={`${edge.from}-${edge.to}`} opacity={opacity}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={colors.faint}
                strokeWidth={3}
                markerEnd="url(#arrow)"
              />
              <text
                x={(x1 + x2) / 2}
                y={(y1 + y2) / 2 - 12}
                textAnchor="middle"
                fill={colors.muted}
                fontFamily={font.mono}
                fontSize={15}
              >
                {edge.label}
              </text>
            </g>
          );
        })}
        {visual.nodes.map((node, index) => {
          const nodeProgress = interpolate(
            progress,
            [index * 0.08, index * 0.08 + 0.16],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
          );
          const x = node.x * 900 + 50;
          const y = node.y * 400 + 50;
          return (
            <g
              key={node.id}
              transform={`translate(${x} ${y}) scale(${0.75 + nodeProgress * 0.25})`}
              opacity={nodeProgress}
            >
              <rect
                x={-76}
                y={-38}
                width={152}
                height={76}
                rx={node.emphasis ? 4 : 16}
                fill={node.emphasis ? colors.amberSoft : colors.boardRaised}
                stroke={node.emphasis ? colors.amber : colors.border}
                strokeWidth={node.emphasis ? 3 : 2}
              />
              <text
                textAnchor="middle"
                dominantBaseline="middle"
                fill={colors.text}
                fontFamily={font.mono}
                fontSize={18}
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function CodeVisual({
  visual,
  progress,
}: {
  visual: Visual;
  progress: number;
}) {
  const lines = visual.code.split("\n");
  const active = new Set(visual.highlightLines);
  return (
    <div
      style={{
        ...panelStyle,
        height: "100%",
        padding: "42px 54px",
        display: "grid",
        gridTemplateRows: "auto 1fr",
      }}
    >
      <div
        style={{
          height: 52,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: `1px solid ${colors.border}`,
          color: colors.faint,
          fontFamily: font.mono,
          fontSize: 19,
        }}
      >
        <span>{visual.language || "code"}</span>
        <span>{visual.statement}</span>
      </div>
      <div
        style={{
          alignSelf: "center",
          background: "#0b1012",
          border: `1px solid ${colors.borderSoft}`,
          padding: "32px 0",
          overflow: "hidden",
        }}
      >
        {lines.map((line, index) => {
          const lineNumber = index + 1;
          const isActive = active.has(lineNumber);
          return (
            <div
              key={lineNumber}
              style={{
                ...revealStyle(index, progress),
                display: "grid",
                gridTemplateColumns: "72px 1fr",
                padding: "12px 28px 12px 0",
                background: isActive ? "rgba(233,184,114,0.09)" : "transparent",
                borderLeft: `4px solid ${isActive ? colors.amber : "transparent"}`,
                fontFamily: font.mono,
                fontSize: 30,
                lineHeight: 1.35,
              }}
            >
              <span style={{ color: colors.faint, textAlign: "center" }}>
                {lineNumber}
              </span>
              <span style={{ color: isActive ? colors.text : colors.muted }}>
                {line || " "}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ComparisonVisual({
  visual,
  progress,
}: {
  visual: Visual;
  progress: number;
}) {
  const midpoint = Math.ceil(visual.items.length / 2);
  const groups = [
    visual.items.slice(0, midpoint),
    visual.items.slice(midpoint),
  ];
  return (
    <div
      style={{
        height: "100%",
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 30,
      }}
    >
      {groups.map((group, groupIndex) => (
        <div
          key={groupIndex}
          style={{
            ...panelStyle,
            padding: "54px 56px",
            borderTop: `6px solid ${groupIndex === 0 ? colors.red : colors.green}`,
          }}
        >
          {group.map((item, index) => (
            <div
              key={item}
              style={{
                ...revealStyle(index + groupIndex, progress),
                fontSize: 32,
                color: colors.text,
                lineHeight: 1.35,
                padding: "24px 0",
                borderBottom: `1px solid ${colors.borderSoft}`,
              }}
            >
              {item}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function TimelineVisual({
  visual,
  progress,
}: {
  visual: Visual;
  progress: number;
}) {
  return (
    <div
      style={{
        ...panelStyle,
        height: "100%",
        padding: "58px 70px",
        display: "flex",
        alignItems: "center",
      }}
    >
      <div
        style={{
          width: "100%",
          position: "relative",
          display: "grid",
          gridTemplateColumns: `repeat(${Math.max(1, visual.items.length)}, 1fr)`,
          gap: 18,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 40,
            right: 40,
            top: 24,
            height: 3,
            background: colors.border,
          }}
        />
        {visual.items.map((item, index) => (
          <div
            key={`${item}-${index}`}
            style={{ ...revealStyle(index, progress), position: "relative" }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                background: index === 0 ? colors.amber : colors.boardRaised,
                border: `3px solid ${index === 0 ? colors.amber : colors.border}`,
                marginBottom: 30,
              }}
            />
            <div
              style={{
                color: colors.text,
                fontSize: 28,
                lineHeight: 1.3,
                paddingRight: 20,
              }}
            >
              {item}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function VisualStage({
  visual,
  durationFrames,
}: {
  visual: Visual;
  durationFrames: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrance = spring({
    fps,
    frame,
    config: { damping: 20, mass: 0.8, stiffness: 120 },
  });
  const progress = frame / Math.max(1, durationFrames - 1);
  const style: React.CSSProperties = {
    height: "100%",
    opacity: entrance,
    transform: `translateY(${(1 - entrance) * 24}px)`,
  };

  let content: React.ReactNode;
  if (visual.kind === "equation")
    content = <EquationVisual visual={visual} progress={progress} />;
  else if (visual.kind === "derivation")
    content = <DerivationVisual visual={visual} progress={progress} />;
  else if (visual.kind === "diagram")
    content = <DiagramVisual visual={visual} progress={progress} />;
  else if (visual.kind === "code")
    content = <CodeVisual visual={visual} progress={progress} />;
  else if (visual.kind === "comparison")
    content = <ComparisonVisual visual={visual} progress={progress} />;
  else if (visual.kind === "timeline")
    content = <TimelineVisual visual={visual} progress={progress} />;
  else content = <ConceptVisual visual={visual} progress={progress} />;

  return <div style={style}>{content}</div>;
}
