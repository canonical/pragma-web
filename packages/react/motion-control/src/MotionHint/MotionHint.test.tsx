import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { frames, PROFILE, REMOVE } from "../testing/fixtures.js";
import MotionHint from "./MotionHint.js";

afterEach(cleanup);

describe("MotionHint", () => {
  it("shows the screen and the words of the caption, and nothing else beside them", () => {
    render(
      <MotionHint
        scene={REMOVE}
        profile={PROFILE}
        autoPlay={false}
        lazy={false}
      >
        {frames}
      </MotionHint>,
    );
    const figure = document.querySelector(".motion-figure") as HTMLElement;
    expect(Array.from(figure.classList)).toEqual(
      expect.arrayContaining([
        "mo-hint",
        "mo-no-title",
        "mo-no-code",
        "mo-no-frame",
        "mo-no-interaction",
        "mo-no-count",
        "mo-no-timeline",
      ]),
    );
    expect(figure.querySelector(".mo-say")?.textContent).toBe(
      "Task 3 is selected.",
    );
  });
  it("takes its frames the way a scene does", () => {
    expect(MotionHint.Frame).toBeDefined();
  });
});
