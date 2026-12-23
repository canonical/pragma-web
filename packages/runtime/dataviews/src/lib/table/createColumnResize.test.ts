import { describe, expect, it, vi } from "vitest";
import {
  createColumnLayout,
  createGridInteraction,
} from "../geometry/index.js";
import type { KeyPress } from "../keyboard/index.js";
import { createMemoryPresentation } from "../presentation/index.js";
import createColumnResize from "./createColumnResize.js";
import type { ColumnResizeConfig } from "./types.js";

const buildPress = (key: string): KeyPress => ({
  key,
  shift: false,
  modified: false,
  composing: false,
  caret: null,
});

/** The resize of a column 100 wide, allowed 50 to 300, over a real layout. */
const createHarness = (
  direction: "ltr" | "rtl" = "ltr",
  requestFrame?: ColumnResizeConfig["requestFrame"],
) => {
  const layout = createColumnLayout({
    table: "fleet",
    columns: [
      {
        id: "name",
        sizing: { kind: "flex", weight: 1, minPx: 50, maxPx: 300 },
      },
    ],
    presentation: createMemoryPresentation(),
  });
  const interaction = createGridInteraction(layout);
  const readWidth = (): number => {
    const sizing = layout.readEffective("name");
    return sizing.kind === "fixed" ? sizing.px : 100;
  };
  const readPreview = (): number | null => {
    const state = interaction.state.get();
    return state.status === "resizing" ? state.previewWidth : null;
  };
  const onPlacing = vi.fn();
  const resize = createColumnResize({
    column: "name",
    interaction,
    read: () => ({
      width: readWidth(),
      bounds: { min: 50, max: 300 },
      direction,
    }),
    onPlacing,
    requestFrame,
  });
  return { interaction, onPlacing, readPreview, readWidth, resize };
};

describe("createColumnResize", () => {
  describe("a drag", () => {
    it("previews the edge under the pointer, and commits where it lifts", () => {
      const { onPlacing, readPreview, readWidth, resize } = createHarness();
      resize.pointerDown(10);
      expect(resize.state.get()).toBe("dragging");
      resize.pointerMove(40);
      expect(readPreview()).toBe(130);
      expect(readWidth()).toBe(100);
      resize.pointerUp(50);
      expect(readWidth()).toBe(140);
      expect(resize.state.get()).toBe("idle");
      expect(onPlacing).not.toHaveBeenCalled();
    });

    it("moves the other way right to left", () => {
      const { readWidth, resize } = createHarness("rtl");
      resize.pointerDown(100);
      resize.pointerUp(70);
      expect(readWidth()).toBe(130);
    });

    it("stops at the widths allowed", () => {
      const { readPreview, resize } = createHarness();
      resize.pointerDown(0);
      resize.pointerMove(900);
      expect(readPreview()).toBe(300);
      resize.pointerMove(-900);
      expect(readPreview()).toBe(50);
    });

    it("commits nothing back where it started, and is no press either", () => {
      const { onPlacing, readPreview, readWidth, resize } = createHarness();
      resize.pointerDown(0);
      resize.pointerMove(20);
      resize.pointerUp(0);
      expect(readWidth()).toBe(100);
      expect(readPreview()).toBeNull();
      expect(resize.state.get()).toBe("idle");
      expect(onPlacing).not.toHaveBeenCalled();
    });

    it("previews nothing within the slop of a press", () => {
      const { readPreview, resize } = createHarness();
      resize.pointerDown(0);
      resize.pointerMove(7);
      expect(readPreview()).toBe(100);
      resize.pointerMove(8);
      expect(readPreview()).toBe(108);
      resize.pointerMove(3);
      expect(readPreview()).toBe(103);
    });

    it("ends at Escape and when cancelled, moving nothing", () => {
      const { readPreview, readWidth, resize } = createHarness();
      const endings = [
        () => resize.cancel(),
        () => expect(resize.press(buildPress("Escape"))).toBe(true),
      ];
      for (const end of endings) {
        resize.pointerDown(0);
        resize.pointerMove(40);
        end();
        expect(readPreview()).toBeNull();
        resize.pointerMove(60);
        resize.pointerUp(60);
        expect(readWidth()).toBe(100);
        expect(resize.state.get()).toBe("idle");
      }
    });

    it("previews once a frame, where the pointer was last", () => {
      const frames: (() => void)[] = [];
      const stop = vi.fn();
      const { readPreview, readWidth, resize } = createHarness("ltr", (run) => {
        frames.push(run);
        return stop;
      });
      resize.pointerDown(10);
      resize.pointerMove(12);
      expect(frames).toHaveLength(0);
      resize.pointerMove(40);
      resize.pointerMove(14);
      expect(frames).toHaveLength(1);
      expect(readPreview()).toBe(100);
      frames.at(0)?.();
      expect(readPreview()).toBe(104);
      // It left the slop between two frames, so it is a drag all the same.
      resize.pointerMove(30);
      expect(frames).toHaveLength(2);
      resize.pointerUp(16);
      expect(stop).toHaveBeenCalledOnce();
      expect(readWidth()).toBe(106);
      resize.pointerDown(10);
      resize.pointerMove(40);
      resize.cancel();
      expect(stop).toHaveBeenCalledTimes(2);
      expect(readPreview()).toBeNull();
    });

    it("goes on when another column's edge is let go of", () => {
      const { interaction, readPreview, resize } = createHarness();
      const other = createColumnResize({
        column: "cores",
        interaction,
        read: () => ({
          width: 100,
          bounds: { min: 0, max: 200 },
          direction: "ltr",
        }),
      });
      resize.pointerDown(0);
      resize.pointerMove(40);
      other.cancel();
      expect(readPreview()).toBe(140);
    });

    it("starts over for a second pointer", () => {
      const { readWidth, resize } = createHarness();
      resize.pointerDown(0);
      resize.pointerMove(40);
      resize.pointerDown(200);
      resize.pointerUp(220);
      expect(readWidth()).toBe(120);
    });
  });

  describe("placing", () => {
    it("starts with a press on the handle, and says how once", () => {
      const { onPlacing, readPreview, resize } = createHarness();
      const heard = vi.fn();
      resize.state.subscribe(heard);
      resize.pointerDown(10);
      resize.pointerUp(12);
      expect(resize.state.get()).toBe("placing");
      expect(onPlacing).toHaveBeenCalledOnce();
      expect(readPreview()).toBeNull();
      expect(heard).toHaveBeenCalledTimes(2);
    });

    it("moves the edge to the next press, within the widths allowed", () => {
      const { readWidth, resize } = createHarness();
      resize.pointerDown(0);
      resize.pointerUp(0);
      resize.place(180);
      expect(readWidth()).toBe(180);
      expect(resize.state.get()).toBe("idle");
      resize.pointerDown(0);
      resize.pointerUp(0);
      resize.place(999);
      expect(readWidth()).toBe(300);
    });

    it("ends without a move for a press elsewhere or on the handle", () => {
      const { onPlacing, readWidth, resize } = createHarness();
      resize.pointerDown(0);
      resize.pointerUp(0);
      resize.place(null);
      expect(resize.state.get()).toBe("idle");
      resize.pointerDown(0);
      resize.pointerUp(0);
      resize.pointerDown(0);
      resize.pointerUp(0);
      expect(resize.state.get()).toBe("idle");
      expect(onPlacing).toHaveBeenCalledTimes(2);
      expect(readWidth()).toBe(100);
    });

    it("takes no width unless it was started", () => {
      const { readWidth, resize } = createHarness();
      resize.place(200);
      expect(readWidth()).toBe(100);
    });

    it("needs no one to say how it works", () => {
      const interaction = createGridInteraction(
        createColumnLayout({
          table: "fleet",
          columns: [{ id: "name", sizing: { kind: "fixed", px: 100 } }],
          presentation: createMemoryPresentation(),
        }),
      );
      const resize = createColumnResize({
        column: "name",
        interaction,
        read: () => ({
          width: 100,
          bounds: { min: 0, max: Number.POSITIVE_INFINITY },
          direction: "ltr",
        }),
      });
      resize.pointerDown(0);
      resize.pointerUp(0);
      expect(resize.state.get()).toBe("placing");
    });
  });

  describe("press", () => {
    it("steps the edge by the arrow towards it, or away", () => {
      const { readWidth, resize } = createHarness();
      expect(resize.press(buildPress("ArrowRight"))).toBe(true);
      expect(readWidth()).toBe(116);
      resize.press(buildPress("ArrowLeft"));
      expect(readWidth()).toBe(100);
    });

    it("turns the arrows around right to left", () => {
      const { readWidth, resize } = createHarness("rtl");
      resize.press(buildPress("ArrowLeft"));
      expect(readWidth()).toBe(116);
    });

    it("takes the arrow at a bound, moving nothing", () => {
      const { readWidth, resize } = createHarness();
      resize.pointerDown(0);
      resize.pointerUp(400);
      expect(resize.press(buildPress("ArrowRight"))).toBe(true);
      expect(readWidth()).toBe(300);
    });

    it("leaves every other key to the browser", () => {
      const { resize } = createHarness();
      expect(resize.press(buildPress("Tab"))).toBe(false);
    });
  });
});
