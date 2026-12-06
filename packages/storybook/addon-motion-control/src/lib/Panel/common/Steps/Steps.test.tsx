import { formatTime } from "@canonical/motion-control/dom";
import { buildTimeline } from "@canonical/motion-control/timeline";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TURN_ON } from "../../../../testing/fixtures.js";
import renderInTheme from "../../../../testing/renderInTheme.js";
import Steps from "./Steps.js";

const TIMELINE = buildTimeline(TURN_ON, () => "");

afterEach(cleanup);

describe("Steps", () => {
  it("names each frame and each interaction, with the time it starts at, its caption and its chapter", () => {
    renderInTheme(<Steps timeline={TIMELINE} current={1} onSeek={vi.fn()} />);
    const steps = screen.getAllByRole("button");
    const at = (index: number): string =>
      formatTime(
        "elapsed",
        TIMELINE.starts.at(index) as number,
        TIMELINE.total,
      );
    expect(steps.map((step) => step.textContent)).toEqual([
      `${at(0)}settings.offNotifications are off.`,
      `${at(1)}TapA tap on the switch.`,
      `${at(2)}settings.onNotifications are on.`,
      `${at(3)}Wait`,
    ]);
    expect(screen.getByText("Done").tagName).toBe("STRONG");
  });
  it("marks the step in view, and the step that waits for the reader", () => {
    renderInTheme(
      <Steps timeline={TIMELINE} current={1} awaiting={1} onSeek={vi.fn()} />,
    );
    expect(
      screen
        .getAllByRole("button")
        .map((step) => step.getAttribute("aria-current")),
    ).toEqual([null, "step", null, null]);
    expect(screen.getAllByRole("button").at(1)?.textContent).toContain(
      "waiting for the reader",
    );
  });
  it("goes to the start of the step the reader picks, unless the steps are held", () => {
    const onSeek = vi.fn();
    const { rerender } = renderInTheme(
      <Steps timeline={TIMELINE} current={0} onSeek={onSeek} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /settings\.on/ }));
    expect(onSeek).toHaveBeenCalledWith(TIMELINE.starts.at(2));
    rerender(
      <Steps timeline={TIMELINE} current={0} disabled onSeek={onSeek} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /settings\.on/ }));
    expect(onSeek).toHaveBeenCalledTimes(1);
  });
  it("takes a class name and the attributes of a list", () => {
    const { container } = renderInTheme(
      <Steps
        timeline={TIMELINE}
        current={0}
        onSeek={vi.fn()}
        className="mine"
        aria-label="Steps"
      />,
    );
    expect(container.querySelector("ol")?.className).toBe(
      "ds motion-control-steps mine",
    );
    expect(screen.getByRole("list", { name: "Steps" })).toBeTruthy();
  });
});
