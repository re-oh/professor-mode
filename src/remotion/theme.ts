import type { CSSProperties } from "react";

export const colors = {
  canvas: "#0a0d0f",
  board: "#111719",
  boardRaised: "#172023",
  border: "#304044",
  borderSoft: "#1f2c30",
  text: "#edf1e8",
  muted: "#9caaa4",
  faint: "#64726d",
  chalk: "#dbe6d5",
  amber: "#e9b872",
  amberSoft: "#5e4728",
  blue: "#86b8d8",
  red: "#df8179",
  green: "#91bd8c",
};

export const font = {
  body: '"Segoe UI", "Helvetica Neue", Arial, sans-serif',
  mono: '"Cascadia Code", "SFMono-Regular", Consolas, monospace',
  display: 'Georgia, "Times New Roman", serif',
};

export const panelStyle: CSSProperties = {
  background: colors.board,
  border: `2px solid ${colors.border}`,
  boxShadow: "0 28px 80px rgba(0,0,0,0.28)",
};
