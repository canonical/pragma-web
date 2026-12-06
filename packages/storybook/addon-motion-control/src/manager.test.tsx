import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import type { ReactElement } from "react";
import type { Addon_BaseType } from "storybook/internal/types";
import { addons, useChannel, useGlobals } from "storybook/manager-api";
import { convert, ThemeProvider, themes } from "storybook/theming";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  ADDON_ID,
  EVENT_COMMAND,
  EVENT_RECORDING,
  EVENT_REQUEST,
  EVENT_SCENES,
  KEY_LAZY,
  KEY_REDUCED_MOTION,
  LINT_PANEL_ID,
  PANEL_ID,
  TOOL_ID,
} from "./constants.js";
import { BROKEN, TURN_ON } from "./testing/fixtures.js";
import makeReport from "./testing/makeReport.js";

// The manager's registry, channel and globals belong to a running Storybook; here they are stood in for, to
// see what the addon registers and what it says and hears.
vi.mock("storybook/manager-api", () => ({
  addons: { register: vi.fn(), add: vi.fn() },
  types: { TOOL: "tool", PANEL: "panel" },
  useChannel: vi.fn(),
  useGlobals: vi.fn(),
}));

/** What each panel and the toolbar listen to, and what they send. */
let listeners: Record<string, (payload: never) => void>;
const emit = vi.fn();
const updateGlobals = vi.fn();
let added: Record<string, Addon_BaseType>;

beforeAll(async () => {
  vi.mocked(useChannel).mockImplementation((map) => {
    listeners = { ...listeners, ...map } as typeof listeners;
    return emit;
  });
  vi.mocked(useGlobals).mockReturnValue([
    { [KEY_LAZY]: "off" },
    updateGlobals,
    {},
    {},
  ]);
  await import("./manager.js");
  const [id, register] = vi.mocked(addons.register).mock.calls.at(0) ?? [];
  expect(id).toBe(ADDON_ID);
  register?.({} as never);
  added = Object.fromEntries(
    vi.mocked(addons.add).mock.calls.map(([key, addon]) => [key, addon]),
  ) as typeof added;
});
afterEach(() => {
  cleanup();
  listeners = {};
  emit.mockReset();
  updateGlobals.mockReset();
});

/** Renders what the addon registered under a key, in Storybook's theme. */
const renderAdded = (key: string, active = true) =>
  render(
    <ThemeProvider theme={convert(themes.light)}>
      {added[key]?.render({ active }) as ReactElement}
    </ThemeProvider>,
  );

describe("manager", () => {
  it("registers a toolbar and two panels, shown for a story only", () => {
    expect(Object.keys(added)).toEqual([TOOL_ID, PANEL_ID, LINT_PANEL_ID]);
    expect(added[PANEL_ID]?.title).toBe("Motion");
    expect(added[LINT_PANEL_ID]?.title).toBe("Motion lint");
    const match = added[TOOL_ID]?.match as (state: {
      viewMode?: string;
    }) => boolean;
    expect(match({ viewMode: "story" })).toBe(true);
    expect(match({ viewMode: "docs" })).toBe(false);
  });

  describe("the toolbar", () => {
    it("shows the globals and sets them", async () => {
      const { container } = renderAdded(TOOL_ID);
      expect(container.textContent).toBe("System motionEverywhere");
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: /^Motion/ }));
      });
      await act(async () => {
        fireEvent.click(screen.getByRole("option", { name: "Reduced motion" }));
      });
      expect(updateGlobals).toHaveBeenCalledWith({
        [KEY_REDUCED_MOTION]: "on",
      });
    });
    it("shows the default for each global not set yet", () => {
      vi.mocked(useGlobals).mockReturnValueOnce([
        { [KEY_REDUCED_MOTION]: "on" },
        updateGlobals,
        {},
        {},
      ]);
      const { container } = renderAdded(TOOL_ID);
      expect(container.textContent).toBe("Reduced motionAs each scene says");
    });
  });

  describe("the panel", () => {
    it("asks for the story's scenes, shows those the preview tells of, and sends what the reader asks", () => {
      renderAdded(PANEL_ID);
      expect(emit).toHaveBeenCalledWith(EVENT_REQUEST);
      expect(screen.getByText("No motion scene in this story.")).toBeTruthy();
      act(() => listeners[EVENT_SCENES]?.([makeReport(TURN_ON)] as never));
      fireEvent.click(screen.getByRole("button", { name: "Play" }));
      expect(emit).toHaveBeenCalledWith(EVENT_COMMAND, {
        id: "turn-on",
        type: "play",
      });
      act(() =>
        listeners[EVENT_RECORDING]?.({
          id: "turn-on",
          progress: 0.5,
        } as never),
      );
      expect(screen.getByRole("status", { name: "Recording" })).toBeTruthy();
    });
    it("hides its content while another panel is shown", () => {
      const { container } = renderAdded(PANEL_ID, false);
      expect(container.querySelector("[hidden]")).toBeTruthy();
    });
  });

  describe("the lint panel", () => {
    it("asks for the story's scenes and checks the casts the preview tells of", () => {
      renderAdded(LINT_PANEL_ID, undefined);
      expect(emit).toHaveBeenCalledWith(EVENT_REQUEST);
      act(() =>
        listeners[EVENT_SCENES]?.([
          makeReport(TURN_ON),
          makeReport(BROKEN),
        ] as never),
      );
      expect(screen.getByText(/1 errors/)).toBeTruthy();
    });
  });
});
