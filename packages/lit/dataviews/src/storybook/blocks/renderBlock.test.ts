import { html } from "lit";
import { describe, expect, it } from "vitest";
import { drawPage, flushUpdates } from "../../../testing/index.js";
import renderBlock from "./renderBlock.js";

describe("renderBlock", () => {
  it("draws a block in a host's shadow root, and again as the block keeps something", () => {
    const page = drawPage(
      renderBlock(
        ({ scripted, state, set }) =>
          html`<button @click=${() => set({ pressed: true })}
            >${scripted && state.pressed === true ? "pressed" : "at rest"}</button
          >`,
      ),
    );
    const host = page.querySelector("story-blocks");
    // The host draws by itself: it is no element of the binding's.
    (host as unknown as { performUpdate: () => void }).performUpdate();
    const button = host?.shadowRoot?.querySelector("button");
    expect(button?.textContent).toBe("at rest");

    button?.click();
    (host as unknown as { performUpdate: () => void }).performUpdate();
    flushUpdates(page);

    expect(button?.textContent).toBe("pressed");
  });
});
