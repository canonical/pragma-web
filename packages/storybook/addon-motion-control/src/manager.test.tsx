import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { createElement, type FC, type ReactElement } from "react";
import type { Addon_BaseType } from "storybook/internal/types";
import {
  addons,
  useChannel,
  useGlobals,
  useParameter,
} from "storybook/manager-api";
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
  EVENT_RECORDING,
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
import standInLayout from "./testing/standInLayout.js";

// The manager's registry, channel, state and globals belong to a running Storybook; here they are stood in for,
// to see what the addon registers and what it says and hears.
vi.mock("storybook/manager-api", () => ({
  addons: { register: vi.fn(), add: vi.fn() },
  types: { TOOL: "tool", PANEL: "panel" },
  useChannel: vi.fn(),
  useGlobals: vi.fn(),
  useParameter: vi.fn(),
  useStorybookApi: vi.fn(),
  useStorybookState: vi.fn(),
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
/** Picks a panel in Storybook's panel area, open unless told it is closed. */
const pickPanel = (selectedPanel: string, open = true): void =>
  standInLayout(selectedPanel, [PANEL_ID, LINT_PANEL_ID], {
    bottomPanelHeight: open ? 300 : 0,
  });

beforeAll(async () => {
  vi.mocked(useChannel).mockImplementation((map) => {
    for (const [event, listener] of Object.entries(map)) {
      listeners[event] = [...(listeners[event] ?? []), listener as never];
    }
    return emit;
  });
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
  vi.mocked(useGlobals).mockReturnValue([
    { [GLOBAL_KEY]: { reducedMotion: "user" } },
    updateGlobals,
    {},
    {},
  ]);
  vi.mocked(useParameter).mockReturnValue({});
});
afterEach(() => {
  cleanup();
  emit.mockReset();
  updateGlobals.mockReset();
});

/** Renders what the addon registered under a key as Storybook does, told it is active, in Storybook's theme. */
const renderAdded = (key: string) =>
  renderInTheme(added[key]?.render({ active: true }) as ReactElement);
const isLocked = (): boolean =>
  screen
    .getByRole("button", { name: /^Reduced motion/ })
    .getAttribute("aria-disabled") === "true";

describe("manager", () => {
  it("registers a toolbar control and two panels, shown for a story only, that a story can switch off", () => {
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
    it("shows the addon's global and sets what the reader picks in it", async () => {
      const { container } = renderAdded(TOOL_ID);
      expect(container.textContent).toBe("Motion:System");
      await act(async () => {
        fireEvent.click(
          screen.getByRole("button", { name: /^Reduced motion/ }),
        );
      });
      await act(async () => {
        fireEvent.click(screen.getByRole("option", { name: "Reduced" }));
      });
      expect(updateGlobals).toHaveBeenCalledWith({
        [GLOBAL_KEY]: { reducedMotion: "always" },
      });
    });
    it("stands at the default before the global is set", () => {
      vi.mocked(useGlobals).mockReturnValue([{}, updateGlobals, {}, {}]);
      const { container } = renderAdded(TOOL_ID);
      expect(container.textContent).toBe("Motion:System");
      expect(isLocked()).toBe(false);
    });
    it("takes a global that holds a word, as a link written by hand may, for the default, and sets a whole setting over it", async () => {
      vi.mocked(useGlobals).mockReturnValue([
        { [GLOBAL_KEY]: "always" },
        updateGlobals,
        {},
        {},
      ]);
      const { container } = renderAdded(TOOL_ID);
      expect(container.textContent).toBe("Motion:System");
      await act(async () => {
        fireEvent.click(
          screen.getByRole("button", { name: /^Reduced motion/ }),
        );
      });
      await act(async () => {
        fireEvent.click(screen.getByRole("option", { name: "Full" }));
      });
      expect(updateGlobals).toHaveBeenCalledWith({
        [GLOBAL_KEY]: { reducedMotion: "never" },
      });
    });
    it("reads System for a reduced motion the addon does not have, as a link written by hand may hold", () => {
      vi.mocked(useGlobals).mockReturnValue([
        { [GLOBAL_KEY]: { reducedMotion: "bogus" } },
        updateGlobals,
        {},
        {},
      ]);
      const { container } = renderAdded(TOOL_ID);
      expect(container.textContent).toBe("Motion:System");
    });
    it("is locked while the story sets the global", () => {
      vi.mocked(useGlobals).mockReturnValue([
        { [GLOBAL_KEY]: { reducedMotion: "always" } },
        updateGlobals,
        { [GLOBAL_KEY]: { reducedMotion: "always" } },
        {},
      ]);
      const { container } = renderAdded(TOOL_ID);
      expect(container.textContent).toBe("Motion:Reduced");
      expect(isLocked()).toBe(true);
    });
    it("is locked while a scene records, and again not once it is over", () => {
      vi.mocked(useGlobals).mockReturnValue([
        {},
        updateGlobals,
        undefined as never,
        {},
      ]);
      renderAdded(TOOL_ID);
      expect(isLocked()).toBe(false);
      hear(EVENT_RECORDING, { id: "a", progress: 0.2 });
      expect(isLocked()).toBe(true);
      hear(EVENT_RECORDING, { id: "a", progress: 1, outcome: "saved" });
      expect(isLocked()).toBe(false);
    });
    it("is gone for a story that switches the addon off", () => {
      vi.mocked(useParameter).mockReturnValue({ disable: true });
      const { container } = renderAdded(TOOL_ID);
      expect(container.textContent).toBe("");
    });
  });

  describe("the panel", () => {
    it("listens while it is the panel in view, to where the scenes are too, shows them and sends what the reader asks", () => {
      pickPanel(PANEL_ID);
      renderAdded(PANEL_ID);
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
    it("neither listens nor draws while another panel is in view, though Storybook says it is active", () => {
      pickPanel(LINT_PANEL_ID);
      const { container } = renderAdded(PANEL_ID);
      expect(container.querySelector(".motion-control-panel")).toBeNull();
      expect(emit).not.toHaveBeenCalled();
    });
    it("neither listens nor draws once the panel area is closed, though Storybook still says it is shown", () => {
      pickPanel(PANEL_ID, false);
      renderAdded(PANEL_ID);
      expect(emit).not.toHaveBeenCalled();
    });
  });

  describe("the lint panel", () => {
    it("listens while it is the panel in view, to what scenes there are only, and checks the casts", () => {
      pickPanel(LINT_PANEL_ID);
      renderAdded(LINT_PANEL_ID);
      expect(emit).toHaveBeenCalledWith(EVENT_LISTEN, {
        listener: "lint",
        ticks: false,
      });
      hear(EVENT_SCENES, [makeReport(TURN_ON), makeReport(BROKEN)]);
      expect(screen.getByText(/1 errors/)).toBeTruthy();
    });
    it("neither listens nor draws while another panel is in view", () => {
      pickPanel(PANEL_ID);
      const { container } = renderAdded(LINT_PANEL_ID);
      expect(container.querySelector(".motion-control-lint")).toBeNull();
      expect(emit).not.toHaveBeenCalled();
    });
    it("counts in its title what the check found, whether it is in view or not", () => {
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

  it("draws nothing for a panel Storybook does not say is active", () => {
    pickPanel(PANEL_ID);
    const { container } = renderInTheme(
      added[PANEL_ID]?.render({}) as ReactElement,
    );
    expect(container.querySelector(".motion-control-panel")).toBeNull();
  });
});
