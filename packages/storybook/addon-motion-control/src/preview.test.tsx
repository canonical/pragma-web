import { MotionScene } from "@canonical/react-motion-control";
import { cleanup, render, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { composeStory, setProjectAnnotations } from "storybook/preview-api";
import { afterEach, describe, expect, it } from "vitest";
import { withMotionControl } from "./lib/index.js";
import * as motionControl from "./preview.js";
import { frames, TURN_ON } from "./testing/fixtures.js";

afterEach(() => {
  cleanup();
  setProjectAnnotations([]);
});

/** Renders a story as portable stories and Vitest do, with the addon's preview entry as project annotations. */
const renderPortable = (story: object = {}) => {
  setProjectAnnotations([motionControl]);
  const Story = composeStory(
    {
      render: () => (
        <MotionScene scene={TURN_ON} autoPlay={false}>
          {frames}
        </MotionScene>
      ),
      ...story,
    },
    { title: "Scene" },
  ) as unknown as () => ReactElement;
  return render(<Story />);
};

describe("preview", () => {
  it("wraps every story in the decorator, with the addon's global at its default", () => {
    expect(motionControl.default.decorators).toEqual([withMotionControl]);
    expect(motionControl.default.initialGlobals).toEqual({
      motionControl: { reducedMotion: "user" },
    });
  });
  it("is what portable stories and Vitest hand to setProjectAnnotations, imported whole", () => {
    const { container } = renderPortable();
    // The addon is on: the scene is laid out and shows its screen alone.
    expect(container.querySelector("figure")?.className).toContain(
      "mo-no-caption",
    );
    expect(
      container.querySelector<HTMLElement>("[data-frame]")?.style.opacity,
    ).not.toBe("1");
  });
  it("holds a portable story at the pose its own global sets, and marks its figure once it is drawn", async () => {
    const { container } = renderPortable({
      globals: { motionControl: { pose: "settings.on" } },
    });
    await waitFor(() =>
      expect(
        container.querySelector("figure")?.getAttribute("data-motion-posed"),
      ).toBe("settings.on"),
    );
    expect(
      container.querySelector<HTMLElement>("[data-current]")?.dataset.frame,
    ).toBe("settings.on");
  });
  it("plays a portable story as its own global says", () => {
    const { container } = renderPortable({
      globals: { motionControl: { reducedMotion: "always" } },
    });
    expect(
      container.querySelector<HTMLElement>("[data-frame]")?.style.opacity,
    ).toBe("1");
  });
});
