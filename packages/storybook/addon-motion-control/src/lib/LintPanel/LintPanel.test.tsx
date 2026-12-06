import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BROKEN, TURN_ON } from "../../testing/fixtures.js";
import makeReport from "../../testing/makeReport.js";
import renderInTheme from "../../testing/renderInTheme.js";
import LintPanel from "./LintPanel.js";

afterEach(cleanup);

describe("LintPanel", () => {
  it("says so when the story has no scene", () => {
    const { container } = renderInTheme(
      <LintPanel reports={[]} className="mine" />,
    );
    expect(screen.getByText("No motion scene in this story.")).toBeTruthy();
    expect(
      container.querySelector(".ds.motion-control-lint.mine"),
    ).toBeTruthy();
  });
  it("prints what the check of the story's casts found, line by line, with a last line that counts", () => {
    renderInTheme(
      <LintPanel reports={[makeReport(TURN_ON), makeReport(BROKEN)]} />,
    );
    const lines = (screen.getByText(/scenes/).textContent ?? "").split("\n");
    expect(lines.some((line) => /^error .*settings\.gone/.test(line))).toBe(
      true,
    );
    expect(lines.at(-1)).toMatch(/^2 scenes: 1 errors, \d+ warnings$/);
  });
});
