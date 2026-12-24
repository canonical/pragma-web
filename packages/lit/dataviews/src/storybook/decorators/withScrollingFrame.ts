import type { Decorator } from "@storybook/web-components-vite";
import { html } from "lit";
import { styleMap } from "lit/directives/style-map.js";

/**
 * A frame of the given height that scrolls its content, as a panel would.
 *
 * @param height - The frame's greatest height, as CSS spells one.
 * @returns The decorator.
 */
export default function withScrollingFrame(height: string): Decorator {
  return (story) =>
    html`<div style=${styleMap({ maxHeight: height, overflow: "auto" })}
      >${story()}</div
    >`;
}
