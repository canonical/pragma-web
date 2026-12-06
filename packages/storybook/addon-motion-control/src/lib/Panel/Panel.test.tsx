import { formatTime } from "@canonical/motion-control/dom";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NEEDS_PROVIDER } from "../../constants.js";
import { TURN_OFF, TURN_ON } from "../../testing/fixtures.js";
import makeReport, { makeTick } from "../../testing/makeReport.js";
import renderInTheme from "../../testing/renderInTheme.js";
import nameStep from "../nameStep.js";
import type { Recording, SceneTick } from "../types.js";
import Panel from "./Panel.js";
import type { PanelProps } from "./types.js";

// Counted, to see that the steps draw again only when the step in view changes.
vi.mock("../nameStep.js", async (load) => {
  const actual = await load<typeof import("../nameStep.js")>();
  return { default: vi.fn(actual.default) };
});

afterEach(() => {
  cleanup();
  vi.mocked(nameStep).mockClear();
});

const REPORT = makeReport(TURN_ON);
const { total } = REPORT.timeline;
const ID = "turn-on";

const props = (
  tick: Partial<SceneTick> = {},
  more: Partial<PanelProps> = {},
): PanelProps => ({
  reports: [REPORT],
  ticks: { [ID]: makeTick(ID, tick) },
  onCommand: vi.fn(),
  ...more,
});
const findButton = (name: string | RegExp): HTMLElement =>
  screen.getByRole("button", { name });
const isDisabled = (name: string | RegExp): boolean =>
  screen
    .getByRole(name === "Loop" ? "switch" : "button", { name })
    .getAttribute("aria-disabled") === "true";
const readStatus = (): string | null => screen.getByRole("status").textContent;
const readCommands = (onCommand: PanelProps["onCommand"]) =>
  vi.mocked(onCommand).mock.calls.map(([command]) => command);

describe("Panel", () => {
  it("says so when the story has no scene", () => {
    const { container } = renderInTheme(
      <Panel reports={[]} ticks={{}} onCommand={vi.fn()} className="mine" />,
    );
    expect(screen.getByText("No motion scene in this story.")).toBeTruthy();
    expect(
      container.querySelector(".ds.motion-control-panel.mine"),
    ).toBeTruthy();
  });

  it("says why when the preview cannot reach the story's scenes", () => {
    renderInTheme(
      <Panel reports={[]} ticks={{}} unsupported onCommand={vi.fn()} />,
    );
    expect(screen.getByText(NEEDS_PROVIDER)).toBeTruthy();
    expect(screen.queryByText("No motion scene in this story.")).toBeNull();
  });

  it("shows the scene's title, speed, time and steps, with the time out of any live region", () => {
    renderInTheme(<Panel {...props({ time: 1200, speed: 0.5 })} />);
    expect(screen.getByText("Turning notifications on")).toBeTruthy();
    expect(findButton(/^Speed/).textContent).toBe("½×");
    const time = `1.2 s / ${formatTime("total", 0, total)}`;
    const readout = screen.getByText(time);
    expect(readout.closest('[role="status"], [aria-live], output')).toBeNull();
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(screen.queryByRole("button", { name: /^Scene/ })).toBeNull();
  });

  it("reads the caption of the step in view, which the frame leaves out: the frame, the interaction, the count and the words", () => {
    const { container, rerender } = renderInTheme(<Panel {...props()} />);
    const readCaption = (): string | null | undefined =>
      container.querySelector(".motion-control-caption")?.textContent;
    expect(readCaption()).toBe("S1settings.off01 / 04Notifications are off.");
    rerender(
      <Panel
        {...props({ position: { index: 1, progress: 0.5 }, time: 1000 })}
      />,
    );
    expect(readCaption()).toBe("S1settings.offTap02 / 04A tap on the switch.");
    rerender(
      <Panel
        {...props({ position: { index: 1, progress: 0 }, awaiting: 1 })}
      />,
    );
    expect(readCaption()).toContain("Your turn · Tap");
  });

  it("stands at the start before the preview says where the scene is", () => {
    renderInTheme(<Panel {...props()} ticks={{}} />);
    expect(
      screen.getByText(`0.0 s / ${formatTime("total", 0, total)}`),
    ).toBeTruthy();
  });

  it("asks the preview to move the scene: start, back, play, forward, end, speed, loop, a step and the bar", () => {
    const onCommand = vi.fn();
    renderInTheme(
      <Panel
        {...props({ position: { index: 1, progress: 0.5 }, time: 1000 })}
        onCommand={onCommand}
      />,
    );
    fireEvent.click(findButton("Go to start"));
    fireEvent.click(findButton("Previous keyframe"));
    fireEvent.click(findButton("Play"));
    fireEvent.click(findButton("Next keyframe"));
    fireEvent.click(findButton("Go to end"));
    fireEvent.click(findButton(/^Speed/));
    fireEvent.click(screen.getByRole("switch", { name: "Loop" }));
    fireEvent.click(findButton(/settings\.on/));
    fireEvent.change(screen.getByRole("slider", { name: "Moment" }), {
      target: { value: "500" },
    });
    expect(readCommands(onCommand)).toEqual([
      { id: ID, type: "seek", time: 0 },
      { id: ID, type: "step", direction: -1 },
      { id: ID, type: "play" },
      { id: ID, type: "step", direction: 1 },
      { id: ID, type: "seek", time: total },
      { id: ID, type: "speed" },
      { id: ID, type: "loop", on: false },
      { id: ID, type: "seek", time: REPORT.timeline.starts.at(2) },
      { id: ID, type: "seek", time: 500 },
    ]);
  });

  it("pauses a playing scene the reader scrubs, and offers to pause it", () => {
    const onCommand = vi.fn();
    renderInTheme(
      <Panel
        {...props({ playing: true, loop: false })}
        onCommand={onCommand}
      />,
    );
    fireEvent.click(findButton("Pause"));
    fireEvent.click(screen.getByRole("switch", { name: "Loop" }));
    fireEvent.change(screen.getByRole("slider", { name: "Moment" }), {
      target: { value: "700" },
    });
    expect(readCommands(onCommand)).toEqual([
      { id: ID, type: "pause" },
      { id: ID, type: "loop", on: true },
      { id: ID, type: "pause" },
      { id: ID, type: "seek", time: 700 },
    ]);
  });

  it("offers only what can act: not back or to the start at the start, not forward or to the end at the end", () => {
    const { rerender } = renderInTheme(<Panel {...props()} />);
    expect(isDisabled("Go to start")).toBe(true);
    expect(isDisabled("Previous keyframe")).toBe(true);
    expect(isDisabled("Next keyframe")).toBe(false);
    expect(isDisabled("Go to end")).toBe(false);
    rerender(
      <Panel
        {...props({ position: { index: 3, progress: 1 }, time: total })}
      />,
    );
    expect(isDisabled("Go to start")).toBe(false);
    expect(isDisabled("Previous keyframe")).toBe(false);
    expect(isDisabled("Next keyframe")).toBe(true);
    expect(isDisabled("Go to end")).toBe(true);
  });

  it("tells a screen reader when the scene plays and where it stops, with the step that waits", () => {
    const { rerender } = renderInTheme(<Panel {...props({ playing: true })} />);
    expect(readStatus()).toBe("Playing.");
    rerender(
      <Panel
        {...props({
          position: { index: 1, progress: 0.5 },
          time: 1200,
          awaiting: 1,
        })}
      />,
    );
    expect(readStatus()).toBe(
      "Paused, step 2 of 4: Tap, waiting for the reader.",
    );
    expect(screen.getByText("waiting for the reader")).toBeTruthy();
    rerender(<Panel {...props()} />);
    expect(readStatus()).toBe("Paused, step 1 of 4: settings.off.");
  });
  it("says nothing new when a paused scene is sought within its step: the time is the bar's to say", () => {
    const { rerender } = renderInTheme(<Panel {...props({ time: 100 })} />);
    const before = readStatus();
    rerender(
      <Panel
        {...props({ position: { index: 0, progress: 0.5 }, time: 400 })}
      />,
    );
    expect(readStatus()).toBe(before);
  });

  it("draws the steps again only when the step in view changes", () => {
    const { rerender } = renderInTheme(<Panel {...props()} />);
    vi.mocked(nameStep).mockClear();
    rerender(
      <Panel
        {...props({ position: { index: 0, progress: 0.5 }, time: 400 })}
      />,
    );
    // The announcement names the step in view; the steps themselves are not drawn again.
    expect(nameStep).toHaveBeenCalledTimes(1);
    rerender(
      <Panel
        {...props({ position: { index: 1, progress: 0.5 }, time: 1000 })}
      />,
    );
    expect(nameStep).toHaveBeenCalledTimes(
      1 + 1 + REPORT.timeline.steps.length,
    );
  });

  describe("recording", () => {
    const at = (recording: Recording, onCommand = vi.fn()) =>
      renderInTheme(<Panel {...props({}, { recording, onCommand })} />);

    it("asks the preview to record the scene as a GIF or a video", () => {
      const onCommand = vi.fn();
      renderInTheme(<Panel {...props({}, { onCommand })} />);
      fireEvent.click(findButton("Record a GIF"));
      fireEvent.click(findButton("Record a video"));
      expect(readCommands(onCommand)).toEqual([
        { id: ID, type: "record", format: "gif" },
        { id: ID, type: "record", format: "mp4" },
      ]);
    });
    it("says how far a recording is, holds everything else still, and offers to cancel it", () => {
      const onCommand = vi.fn();
      at({ id: ID, progress: 0.42 }, onCommand);
      expect(screen.getByText("42%")).toBeTruthy();
      expect(readStatus()).toBe("Recording the scene.");
      for (const name of [
        "Play",
        "Next keyframe",
        "Go to end",
        "Loop",
        "Record a GIF",
        "Record a video",
      ]) {
        expect(isDisabled(name)).toBe(true);
      }
      expect(
        (screen.getByRole("slider", { name: "Moment" }) as HTMLInputElement)
          .disabled,
      ).toBe(true);
      fireEvent.click(findButton("Cancel recording"));
      expect(readCommands(onCommand)).toEqual([{ id: ID, type: "cancel" }]);
    });
    it("holds every scene, and the choice of them, while any scene records, and cancels the one that records", () => {
      const onCommand = vi.fn();
      renderInTheme(
        <Panel
          reports={[
            makeReport(TURN_ON, { id: "a" }),
            makeReport(TURN_OFF, { id: "b" }),
          ]}
          ticks={{}}
          recording={{ id: "b", progress: 0.3 }}
          onCommand={onCommand}
        />,
      );
      expect(isDisabled("Play")).toBe(true);
      expect(isDisabled(/^Scene/)).toBe(true);
      expect(screen.getByText("30%")).toBeTruthy();
      fireEvent.click(findButton("Cancel recording"));
      expect(readCommands(onCommand)).toEqual([{ id: "b", type: "cancel" }]);
    });
    it("says once that a recording is saved or cancelled", () => {
      at({ id: ID, progress: 1, outcome: "saved" });
      expect(readStatus()).toBe("Recording saved.");
      expect(isDisabled("Record a GIF")).toBe(false);
      cleanup();
      at({ id: ID, progress: 1, outcome: "cancelled" });
      expect(readStatus()).toBe("Recording cancelled.");
    });
    it("says why a recording failed", () => {
      at({ id: ID, progress: 1, outcome: "failed", error: "no encoder" });
      expect(screen.getByRole("alert").textContent).toBe(
        "Could not record: no encoder",
      );
      expect(readStatus()).toBe("");
    });
    it("leaves alone the recording of another scene", () => {
      at({
        id: "turn-off",
        progress: 1,
        outcome: "failed",
        error: "elsewhere",
      });
      expect(screen.queryByRole("alert")).toBeNull();
      expect(isDisabled("Record a GIF")).toBe(false);
    });
  });

  it("offers a choice of the story's scenes, telling two uses of one cast apart, and moves the one chosen", async () => {
    const onCommand = vi.fn();
    renderInTheme(
      <Panel
        reports={[
          makeReport(TURN_ON, { id: "a" }),
          makeReport(TURN_ON, { id: "b" }),
          makeReport(TURN_OFF, { id: "c" }),
        ]}
        ticks={{}}
        onCommand={onCommand}
      />,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^Scene/ }));
    });
    expect(screen.getAllByRole("option").map((one) => one.textContent)).toEqual(
      [
        "Turning notifications on (1)",
        "Turning notifications on (2)",
        "Turning notifications off",
      ],
    );
    await act(async () => {
      fireEvent.click(
        screen.getByRole("option", { name: "Turning notifications on (2)" }),
      );
    });
    fireEvent.click(findButton("Play"));
    expect(onCommand).toHaveBeenCalledWith({ id: "b", type: "play" });
  });

  it("stands at the start on a tick that names a step the scene, laid out again, no longer has", () => {
    renderInTheme(
      <Panel
        {...props({ position: { index: 9, progress: 0.5 }, time: 9000 })}
      />,
    );
    expect(readStatus()).toBe("Paused, step 1 of 4: settings.off.");
  });

  it("keeps the choice of scenes open as the reader browses it by key, each scene taken as it is reached", async () => {
    renderInTheme(
      <Panel
        reports={[
          makeReport(TURN_ON, { id: "a" }),
          makeReport(TURN_OFF, { id: "b" }),
        ]}
        ticks={{}}
        onCommand={vi.fn()}
      />,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^Scene/ }));
    });
    for (const name of [
      "Turning notifications on",
      "Turning notifications off",
    ]) {
      await act(async () => {
        fireEvent.keyDown(document.activeElement as Element, {
          key: "ArrowDown",
        });
      });
      expect(document.activeElement).toBe(screen.getByRole("option", { name }));
    }
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Scene/ }).textContent).toBe(
      "Turning notifications off",
    );
    // The choice names the scene in view: its title is not said twice.
    expect(screen.getByRole("toolbar").querySelector("strong")).toBeNull();
  });

  describe("focus when a recording ends", () => {
    const recordingAt = (
      recording: Recording | undefined,
      reports = [REPORT],
    ) => <Panel {...props({}, { recording, reports })} />;

    it("goes back to the button that started the recording, when it was on Cancel", () => {
      const { rerender } = renderInTheme(recordingAt(undefined));
      fireEvent.click(findButton("Record a video"));
      rerender(recordingAt({ id: ID, progress: 0.5 }));
      findButton("Cancel recording").focus();
      rerender(recordingAt({ id: ID, progress: 1, outcome: "cancelled" }));
      expect(document.activeElement).toBe(findButton("Record a video"));
    });
    it("goes to the panel when the recording was started elsewhere", () => {
      const { rerender } = renderInTheme(
        recordingAt({ id: ID, progress: 0.5 }),
      );
      findButton("Cancel recording").focus();
      rerender(recordingAt({ id: ID, progress: 1, outcome: "saved" }));
      expect(document.activeElement).toBe(
        screen.getByRole("region", { name: "Motion player" }),
      );
    });
    it("stays where the reader put it elsewhere, and is not lost when the story has no scene left", () => {
      const { rerender } = renderInTheme(
        recordingAt({ id: ID, progress: 0.5 }),
      );
      findButton(/^Speed/).focus();
      rerender(recordingAt({ id: ID, progress: 1, outcome: "saved" }));
      expect(document.activeElement).toBe(findButton(/^Speed/));
      rerender(recordingAt({ id: ID, progress: 0.5 }, []));
      (document.activeElement as HTMLElement).blur();
      rerender(recordingAt(undefined, []));
      expect(document.activeElement).toBe(document.body);
    });
  });

  describe("keyboard", () => {
    const readRegion = (): HTMLElement =>
      screen.getByRole("region", { name: "Motion player" });
    const press = (
      key: string,
      target: Element = readRegion(),
      modifiers: Partial<KeyboardEventInit> = {},
    ) => {
      fireEvent.keyDown(target, { key, ...modifiers });
    };
    const readStep = (name: RegExp): HTMLElement =>
      screen.getByRole("button", { name });

    it("takes focus on its body, so its keys work there", () => {
      renderInTheme(<Panel {...props()} />);
      expect(readRegion().tabIndex).toBe(-1);
    });
    it("plays and pauses with Space, steps with the arrows, goes to the ends with Home and End, loops with L", () => {
      const onCommand = vi.fn();
      const { rerender } = renderInTheme(
        <Panel
          {...props({ position: { index: 1, progress: 0.5 }, time: 1000 })}
          onCommand={onCommand}
        />,
      );
      press(" ");
      press("ArrowLeft", readStep(/settings\.off/));
      press("ArrowRight", readStep(/settings\.on/));
      press("Home", readStep(/Wait/));
      press("End");
      press("l");
      rerender(
        <Panel
          {...props({ playing: true, loop: false })}
          onCommand={onCommand}
        />,
      );
      press(" ", screen.getByRole("slider", { name: "Moment" }));
      press("L", readStep(/Tap/));
      expect(readCommands(onCommand)).toEqual([
        { id: ID, type: "play" },
        { id: ID, type: "step", direction: -1 },
        { id: ID, type: "step", direction: 1 },
        { id: ID, type: "seek", time: 0 },
        { id: ID, type: "seek", time: total },
        { id: ID, type: "loop", on: false },
        { id: ID, type: "pause" },
        { id: ID, type: "loop", on: true },
      ]);
    });
    it("leaves to the toolbar its arrows, to a button its Space and to Storybook a key with a modifier", () => {
      const onCommand = vi.fn();
      renderInTheme(
        <Panel
          {...props({ position: { index: 1, progress: 0.5 }, time: 1000 })}
          onCommand={onCommand}
        />,
      );
      // The toolbar moves focus between its controls with the arrows, and keeps them.
      press("ArrowRight", findButton("Play"));
      press("ArrowLeft", findButton("Play"));
      // Space on a button presses the button, which the browser does itself.
      press(" ", findButton("Next keyframe"));
      press(" ", readStep(/Tap/));
      press("ArrowRight", readStep(/Tap/), { altKey: true });
      press("ArrowLeft", readStep(/Tap/), { metaKey: true });
      press("l", readRegion(), { ctrlKey: true });
      expect(readCommands(onCommand)).toEqual([]);
    });
    it("leaves alone a key that cannot act, belongs to a control, or comes while the scene records", () => {
      const onCommand = vi.fn();
      const { rerender } = renderInTheme(
        <Panel {...props({}, { onCommand })} />,
      );
      press("ArrowLeft");
      press("x");
      press("Home", screen.getByRole("slider", { name: "Moment" }));
      rerender(
        <Panel
          {...props({ position: { index: 3, progress: 1 } }, { onCommand })}
        />,
      );
      press("ArrowRight");
      rerender(
        <Panel
          {...props({}, { onCommand, recording: { id: ID, progress: 0.5 } })}
        />,
      );
      press(" ");
      expect(readCommands(onCommand)).toEqual([
        // The bar's own Home goes to the start.
        { id: ID, type: "seek", time: 0 },
      ]);
    });
  });
});
