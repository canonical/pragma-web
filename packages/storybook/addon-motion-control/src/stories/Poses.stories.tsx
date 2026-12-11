import { MotionScene } from "@canonical/react-motion-control";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import type {
  MotionControlGlobals,
  MotionControlParameters,
} from "../index.js";
import { PROFILE } from "../testing/demo.js";
import { REPLY, REPLYING } from "../testing/scenes.js";

/**
 * A story held at one moment of its scene, so every snapshot of it is the same picture. The addon's global
 * names the moment as its `pose`: `start`, `end` or the name of a frame. The story opens paused there, with
 * the frame settled and no symbol of an interaction over it; the Motion panel shows that moment, and Play
 * goes on from it. A story that sets no pose plays, and Chromatic's snapshot of it is taken at `end`.
 *
 * The scene here answers a message in five frames: `open`, `open` again once a tap has taken the keys to the
 * reply, `reply`, whose words are typed, and `sent`.
 */
const meta = {
  title: "utils/Motion control/Poses",
  component: MotionScene,
  // A docs page is left alone by the addon, so it would show these stories playing.
  tags: ["!autodocs"],
  args: { scene: REPLYING, profile: PROFILE, children: REPLY },
} satisfies Meta<typeof MotionScene>;

export default meta;

type Story = StoryObj<typeof meta>;

/** `pose: "start"`: the scene's first frame, settled. */
export const AtStart: Story = {
  globals: {
    motionControl: { pose: "start" },
  } satisfies MotionControlGlobals,
};

/**
 * `pose: "reply"`: a frame by its name, settled: the words it types have all arrived. Once the scene is drawn
 * there, its figure carries `data-motion-posed="reply"`, which this story's `play` waits for.
 */
export const AtAFrame: Story = {
  globals: {
    motionControl: { pose: "reply" },
  } satisfies MotionControlGlobals,
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector("figure")).toHaveAttribute(
        "data-motion-posed",
        "reply",
      ),
    );
    await expect(
      canvasElement.querySelector("[data-current] textarea"),
    ).toHaveValue("Friday works. See you there at half past twelve!");
  },
};

/**
 * `pose: "open#2"`: the second time the scene shows `open`, after the tap, so the reply has the focus. `open`
 * alone is the first time.
 */
export const AtARepeatedFrame: Story = {
  globals: {
    motionControl: { pose: "open#2" },
  } satisfies MotionControlGlobals,
};

/** `pose: "end"`: the scene's last moment, with everything it did done. */
export const AtEnd: Story = {
  globals: {
    motionControl: { pose: "end" },
  } satisfies MotionControlGlobals,
};

/**
 * One story, three snapshots: each Chromatic mode sets the addon's global to another pose, so the story is
 * snapshotted at its start, at `reply` and at its end. In Storybook it sets no pose, so it plays.
 */
export const InChromaticModes: Story = {
  parameters: {
    chromatic: {
      modes: {
        start: { motionControl: { pose: "start" } },
        reply: { motionControl: { pose: "reply" } },
        end: { motionControl: { pose: "end" } },
      },
    },
  } satisfies MotionControlParameters,
};
