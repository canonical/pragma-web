import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { createElement, type FC, type ReactElement } from "react";
import type { Addon_BaseType } from "storybook/internal/types";
import { addons, useChannel, useGlobals } from "storybook/manager-api";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  ADDON_ID,
  EVENT_COMMAND,
  EVENT_LISTEN,
  EVENT_SCENES,
  EVENT_TICKS,
  GLOBAL_KEY,
  LINT_PANEL_ID,
  PANEL_ID,
  PARAM_KEY,
  TOOL_ID,
} from "./constants.js";
import { BROKEN, TURN_ON } from "./testing/fixtures.js";
import makeReport, { makeTick } from "./testing/makeReport.js";
import renderInTheme from "./testing/renderInTheme.js";

// The manager's registry, channel and globals belong to a running Storybook; here they are stood in for, to
// see what the addon registers and what it says and hears.
vi.mock("storybook/manager-api", () => ({
  addons: { register: vi.fn(), add: vi.fn() },
  types: { TOOL: "tool", PANEL: "panel" },
  useChannel: vi.fn(),
  useGlobals: vi.fn(),
}));

/** What each panel and the toolbar listen to, and what they send. */
let listeners: Record<string, ((payload: never) => void)[]>;
const emit = vi.fn();
const updateGlobals = vi.fn();
let added: Record<string, Addon_BaseType>;
const hear = (event: string, payload: unknown): void =>
  act(() => {
    for (const listener of listeners[event] ?? []) listener(payload as never);
  });

beforeAll(async () => {
  vi.mocked(useChannel).mockImplementation((map) => {
    for (const [event, listener] of Object.entries(map)) {
      listeners[event] = [...(listeners[event] ?? []), listener as never];
    }
    return emit;
  });
  vi.mocked(useGlobals).mockReturnValue([
    { [GLOBAL_KEY]: { lazy: "everywhere" } },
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
beforeEach(() => {
  listeners = {};
});
afterEach(() => {
  cleanup();
  emit.mockReset();
  updateGlobals.mockReset();
});

/** Renders what the addon registered under a key, in Storybook's theme. */
const renderAdded = (key: string, active?: boolean) =>
  renderInTheme(added[key]?.render({ active }) as ReactElement);

describe("manager", () => {
  it("registers a toolbar and two panels, shown for a story only, that a story can switch off", () => {
    expect(Object.keys(added)).toEqual([TOOL_ID, PANEL_ID, LINT_PANEL_ID]);
    expect(added[PANEL_ID]?.title).toBe("Motion");
    expect(added[PANEL_ID]?.paramKey).toBe(PARAM_KEY);
    expect(added[LINT_PANEL_ID]?.paramKey).toBe(PARAM_KEY);
    const match = added[TOOL_ID]?.match as (state: {
      viewMode?: string;
    }) => boolean;
    expect(match({ viewMode: "story" })).toBe(true);
    expect(match({ viewMode: "docs" })).toBe(false);
  });

  describe("the toolbar", () => {
    it("shows the global and sets it", async () => {
      const { container } = renderAdded(TOOL_ID);
      expect(container.textContent).toBe("System motionEverywhere");
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: /^Motion/ }));
      });
      await act(async () => {
        fireEvent.click(screen.getByRole("option", { name: "Reduced motion" }));
      });
      expect(updateGlobals).toHaveBeenCalledWith({
        [GLOBAL_KEY]: { lazy: "everywhere", reducedMotion: "always" },
      });
    });
    it("shows the defaults before the global is set, and locks when the story sets it", () => {
      vi.mocked(useGlobals).mockReturnValueOnce([
        {},
        updateGlobals,
        { [GLOBAL_KEY]: { reducedMotion: "always" } },
        {},
      ]);
      const { container } = renderAdded(TOOL_ID);
      expect(container.textContent).toBe("System motionAs each scene says");
      expect(
        screen
          .getByRole("button", { name: /^Motion/ })
          .getAttribute("aria-disabled"),
      ).toBe("true");
    });
    it("is not locked when no story globals are given", () => {
      vi.mocked(useGlobals).mockReturnValueOnce([
        {},
        updateGlobals,
        undefined as never,
        {},
      ]);
      renderAdded(TOOL_ID);
      expect(
        screen
          .getByRole("button", { name: /^Motion/ })
          .getAttribute("aria-disabled"),
      ).not.toBe("true");
    });
  });

  describe("the panel", () => {
    it("listens while shown, to where the scenes are too, shows them and sends what the reader asks", () => {
      renderAdded(PANEL_ID, true);
      expect(emit).toHaveBeenCalledWith(EVENT_LISTEN, {
        listener: "panel",
        ticks: true,
      });
      expect(screen.getByText("No motion scene in this story.")).toBeTruthy();
      hear(EVENT_SCENES, [makeReport(TURN_ON)]);
      hear(EVENT_TICKS, [makeTick("turn-on", { playing: true })]);
      fireEvent.click(screen.getByRole("button", { name: "Pause" }));
      expect(emit).toHaveBeenCalledWith(EVENT_COMMAND, {
        id: "turn-on",
        type: "pause",
      });
    });
    it("neither listens nor draws while another panel is shown", () => {
      const { container } = renderAdded(PANEL_ID, false);
      expect(container.querySelector("[hidden]")).toBeTruthy();
      expect(container.querySelector(".motion-control-panel")).toBeNull();
      expect(emit).not.toHaveBeenCalled();
    });
  });

  describe("the lint panel", () => {
    it("listens while shown, to what scenes there are only, and checks the casts", () => {
      renderAdded(LINT_PANEL_ID, true);
      expect(emit).toHaveBeenCalledWith(EVENT_LISTEN, {
        listener: "lint",
        ticks: false,
      });
      hear(EVENT_SCENES, [makeReport(TURN_ON), makeReport(BROKEN)]);
      expect(screen.getByText(/1 errors/)).toBeTruthy();
    });
    it("neither listens nor draws while another panel is shown", () => {
      const { container } = renderAdded(LINT_PANEL_ID);
      expect(container.querySelector(".motion-control-lint")).toBeNull();
      expect(emit).not.toHaveBeenCalled();
    });
    it("counts in its title what the check found, whether it is shown or not", () => {
      const Title = added[LINT_PANEL_ID]?.title as FC;
      const { container } = renderInTheme(createElement(Title));
      expect(emit).toHaveBeenCalledWith(EVENT_LISTEN, {
        listener: "lint-title",
        ticks: false,
      });
      hear(EVENT_SCENES, [makeReport(BROKEN)]);
      expect(container.textContent).toMatch(/^Motion lint[1-9]/);
    });
  });
});
