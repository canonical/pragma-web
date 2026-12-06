import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TURN_OFF, TURN_ON } from "../../testing/fixtures.js";
import makeReport from "../../testing/makeReport.js";
import Panel from "./Panel.js";

afterEach(cleanup);

const findButton = (name: string | RegExp): HTMLElement =>
  screen.getByRole("button", { name });

describe("Panel", () => {
  it("says so when the story has no scene", () => {
    render(<Panel reports={[]} onCommand={vi.fn()} className="mine" />);
    expect(screen.getByText("No motion scene in this story.").className).toBe(
      "motion-control-panel mine",
    );
  });
  it("shows the scene's title, speed, time and steps", () => {
    const report = makeReport(TURN_ON, { time: 1200, speed: 0.5 });
    render(<Panel reports={[report]} onCommand={vi.fn()} />);
    expect(screen.getByText("Turning notifications on")).toBeTruthy();
    expect(findButton("Speed").textContent).toBe("½×");
    expect(screen.getByRole("status", { name: "Time" }).textContent).toBe(
      `1.2 s / ${(report.timeline.total / 1000).toFixed(1)} s`,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(screen.queryByRole("combobox")).toBeNull();
  });
  it("asks the preview to play, pause, step, change the speed and seek the scene", () => {
    const onCommand = vi.fn();
    const { rerender } = render(
      <Panel reports={[makeReport(TURN_ON)]} onCommand={onCommand} />,
    );
    fireEvent.click(findButton("Play"));
    fireEvent.click(findButton("Previous keyframe"));
    fireEvent.click(findButton("Next keyframe"));
    fireEvent.click(findButton("Speed"));
    fireEvent.click(findButton(/settings\.on/));
    fireEvent.change(screen.getByRole("slider", { name: "Moment" }), {
      target: { value: "500" },
    });
    rerender(
      <Panel
        reports={[makeReport(TURN_ON, { playing: true })]}
        onCommand={onCommand}
      />,
    );
    fireEvent.click(findButton("Pause"));
    fireEvent.change(screen.getByRole("slider", { name: "Moment" }), {
      target: { value: "700" },
    });
    const id = "turn-on";
    expect(onCommand.mock.calls.map(([command]) => command)).toEqual([
      { id, type: "play" },
      { id, type: "step", direction: -1 },
      { id, type: "step", direction: 1 },
      { id, type: "speed" },
      { id, type: "seek", time: makeReport(TURN_ON).timeline.starts.at(2) },
      { id, type: "seek", time: 500 },
      { id, type: "pause" },
      { id, type: "pause" },
      { id, type: "seek", time: 700 },
    ]);
  });
  it("asks the preview to record the scene, and says how far a recording is or why it failed", () => {
    const onCommand = vi.fn();
    const reports = [makeReport(TURN_ON)];
    const { rerender } = render(
      <Panel reports={reports} onCommand={onCommand} />,
    );
    fireEvent.click(findButton("Record a GIF"));
    fireEvent.click(findButton("Record a video"));
    expect(onCommand.mock.calls.map(([command]) => command)).toEqual([
      { id: "turn-on", type: "record", format: "gif" },
      { id: "turn-on", type: "record", format: "mp4" },
    ]);
    rerender(
      <Panel
        reports={reports}
        recording={{ id: "turn-on", progress: 0.42 }}
        onCommand={onCommand}
      />,
    );
    expect(screen.getByRole("status", { name: "Recording" }).textContent).toBe(
      "42%",
    );
    expect((findButton("Record a GIF") as HTMLButtonElement).disabled).toBe(
      true,
    );
    rerender(
      <Panel
        reports={reports}
        recording={{ id: "turn-on", progress: 1, error: "no encoder" }}
        onCommand={onCommand}
      />,
    );
    expect(screen.getByRole("alert").textContent).toBe(
      "Could not record: no encoder",
    );
    expect((findButton("Record a GIF") as HTMLButtonElement).disabled).toBe(
      false,
    );
    rerender(
      <Panel
        reports={reports}
        recording={{ id: "turn-off", progress: 0.5, error: "elsewhere" }}
        onCommand={onCommand}
      />,
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("status", { name: "Recording" })).toBeNull();
  });
  it("offers a choice of the story's scenes, and moves the one chosen", () => {
    const onCommand = vi.fn();
    render(
      <Panel
        reports={[makeReport(TURN_ON), makeReport(TURN_OFF)]}
        onCommand={onCommand}
      />,
    );
    const scenes = screen.getByRole("combobox", { name: "Scene" });
    expect((scenes as HTMLSelectElement).value).toBe("turn-on");
    fireEvent.change(scenes, { target: { value: "turn-off" } });
    expect(
      screen.getByText("Turning notifications off", { selector: "strong" }),
    ).toBeTruthy();
    fireEvent.click(findButton("Play"));
    expect(onCommand).toHaveBeenCalledWith({ id: "turn-off", type: "play" });
  });
});
