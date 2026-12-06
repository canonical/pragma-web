import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BROKEN, TURN_OFF, TURN_ON } from "../../testing/fixtures.js";
import makeReport from "../../testing/makeReport.js";
import renderInTheme from "../../testing/renderInTheme.js";
import LintTitle from "./LintTitle.js";

afterEach(cleanup);

describe("LintTitle", () => {
  it("names the panel, and counts nothing when nothing is found", () => {
    const { container } = renderInTheme(
      <LintTitle reports={[makeReport(TURN_ON)]} className="mine" />,
    );
    expect(container.textContent).toBe("Motion lint");
    expect(
      container.querySelector(".ds.motion-control-lint-title.mine"),
    ).toBeTruthy();
  });
  it("counts the warnings", () => {
    const { container } = renderInTheme(
      <LintTitle reports={[makeReport(TURN_OFF)]} />,
    );
    expect(container.textContent).toBe("Motion lint1");
  });
  it("counts the errors and the warnings together", () => {
    const { container } = renderInTheme(
      <LintTitle reports={[makeReport(BROKEN)]} />,
    );
    expect(container.textContent).toMatch(/^Motion lint[1-9]\d*$/);
  });
});
