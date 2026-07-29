import "katex/dist/katex.min.css";
import React from "react";
import type { CalculateMetadataFunction } from "remotion";
import { Composition } from "remotion";
import type { RenderProps, SourceBundle } from "../domain";
import { createDemoPlan } from "../demo-plan";
import { framesForSeconds, planDurationSeconds } from "../timing";
import { Lecture } from "./Lecture";

const previewSources: SourceBundle = {
  createdAt: "2026-01-01T00:00:00.000Z",
  root: "examples",
  files: ["terrain-lod.md"],
  chunks: [
    {
      id: "src-preview",
      file: "terrain-lod.md",
      locator: "L1-L40",
      heading: "Terrain level of detail",
      text: "Preview source.",
    },
  ],
};

const defaultProps: RenderProps = {
  plan: createDemoPlan(previewSources),
  fps: 30,
  width: 1920,
  height: 1080,
  showCaptions: true,
};

const calculateMetadata: CalculateMetadataFunction<RenderProps> = ({
  props,
}) => {
  return {
    durationInFrames: framesForSeconds(
      planDurationSeconds(props.plan),
      props.fps,
    ),
    fps: props.fps,
    width: props.width,
    height: props.height,
    props,
    defaultCodec: "h264",
    defaultPixelFormat: "yuv420p",
  };
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Lecture"
    component={Lecture}
    durationInFrames={90}
    fps={defaultProps.fps}
    width={defaultProps.width}
    height={defaultProps.height}
    defaultProps={defaultProps}
    calculateMetadata={calculateMetadata}
  />
);
