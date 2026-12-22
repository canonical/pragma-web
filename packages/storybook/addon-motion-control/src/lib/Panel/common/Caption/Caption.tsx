// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */

// biome-ignore lint/correctness/noUnusedImports: the JSX below compiles to `React.createElement`, by the pragma above.
import * as React from "react";
import { type StorybookTheme, useTheme } from "storybook/theming/emotion";
import type { CaptionProps } from "./types.js";

const componentCssClassName = "ds motion-control-caption";

/**
 * What a scene's own figure reads under its screen, which the frame leaves out while the panel is the scene's
 * player: that the scene is a clip and what it is about, the frame in view by its code and its name, the
 * interaction while it happens, the chapter or the count of steps, and the caption's words. A step that waits
 * for the reader says it is their turn.
 */
const Caption = ({
  scene,
  caption,
  waiting = false,
  className,
  style,
  ...rest
}: CaptionProps) => {
  const theme = useTheme() as StorybookTheme;
  const muted = { color: theme.textMutedColor };
  const about = [
    scene.clip && "Clip",
    scene.about && `${scene.about.kind}: ${scene.about.name}`,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      style={{ display: "grid", gap: 2, ...style }}
      {...rest}
    >
      {about && <span style={muted}>{about}</span>}
      <span
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "baseline",
          gap: 8,
        }}
      >
        {caption.code && <span style={muted}>{caption.code}</span>}
        <strong>{caption.name}</strong>
        {caption.patternOpacity > 0 && (
          <span style={{ opacity: caption.patternOpacity }}>
            {waiting ? `Your turn · ${caption.pattern}` : caption.pattern}
          </span>
        )}
        <span style={{ marginInlineStart: "auto", ...muted }}>
          {caption.count}
        </span>
      </span>
      {caption.say && <span>{caption.say}</span>}
    </div>
  );
};

export default Caption;
