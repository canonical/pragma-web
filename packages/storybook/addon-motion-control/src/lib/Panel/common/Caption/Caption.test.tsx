import type { Strip } from "@canonical/motion-control/moment";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import renderInTheme from "../../../../testing/renderInTheme.js";
import Caption from "./Caption.js";

const CAPTION: Strip = {
  code: "S1",
  name: "settings.off",
  count: "02 / 04",
  say: "A tap on the switch.",
  pattern: "Tap",
  patternOpacity: 1,
};

afterEach(cleanup);

const readRows = (container: HTMLElement): (string | null)[] =>
  Array.from(
    container.querySelectorAll(".motion-control-caption > *"),
    (row) => row.textContent,
  );

describe("Caption", () => {
  it("reads the frame in view by its code and its name, the interaction, the count and the words", () => {
    const { container } = renderInTheme(
      <Caption scene={{}} caption={CAPTION} className="mine" />,
    );
    expect(
      container.querySelector(".ds.motion-control-caption.mine"),
    ).toBeTruthy();
    expect(readRows(container)).toEqual([
      "S1settings.offTap02 / 04",
      "A tap on the switch.",
    ]);
  });
  it("says first that the scene is a clip, and what it is about", () => {
    const { container } = renderInTheme(
      <Caption
        scene={{ clip: true, about: { kind: "Journey", name: "Sign in" } }}
        caption={CAPTION}
      />,
    );
    expect(readRows(container).at(0)).toBe("Clip · Journey: Sign in");
  });
  it("leaves out what the moment does not have: a code, an interaction, words", () => {
    const { container } = renderInTheme(
      <Caption
        scene={{}}
        caption={{
          ...CAPTION,
          code: "",
          say: "",
          pattern: "",
          patternOpacity: 0,
        }}
      />,
    );
    expect(readRows(container)).toEqual(["settings.off02 / 04"]);
  });
  it("lets the interaction's name fade as the figure does, and drops it once it is gone", () => {
    const { container, rerender } = renderInTheme(
      <Caption scene={{}} caption={{ ...CAPTION, patternOpacity: 0.4 }} />,
    );
    const interaction = Array.from(container.querySelectorAll("span")).find(
      (span) => span.textContent === "Tap",
    );
    expect(interaction?.style.opacity).toBe("0.4");
    rerender(
      <Caption scene={{}} caption={{ ...CAPTION, patternOpacity: 0 }} />,
    );
    expect(container.textContent).not.toContain("Tap");
  });
  it("says it is the reader's turn at a step that waits for them", () => {
    const { container } = renderInTheme(
      <Caption scene={{}} caption={CAPTION} waiting />,
    );
    expect(container.textContent).toContain("Your turn · Tap");
  });
});
