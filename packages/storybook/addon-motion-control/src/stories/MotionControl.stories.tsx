import { MotionScene } from "@canonical/react-motion-control";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { PROFILE } from "../testing/demo.js";
import { HOLD, PHONE, TAP } from "../testing/scenes.js";

/**
 * What the addon does for a story, with no props of the story's own: the Motion panel plays, pauses, steps,
 * scrubs, loops, changes the speed of and records the scene; the Motion lint panel checks its cast; the toolbar
 * plays it as cuts, only near the viewport, or with its own player in the frame as well as in the panel.
 */
const meta = {
  title: "utils/Motion control/Addon",
  component: MotionScene,
  args: { scene: TAP, profile: PROFILE, children: PHONE },
} satisfies Meta<typeof MotionScene>;

export default meta;

type Story = StoryObj<typeof meta>;

/** One scene: the panel is its player, the lint panel checks it, and the frame shows its screen and caption. */
export const Default: Story = {};

/** Two scenes in one story: the panel offers a choice of them, and the lint panel checks both casts. */
export const TwoScenes: Story = {
  render: (args) => (
    <div className="demo-grid">
      <MotionScene {...args} />
      <MotionScene {...args} scene={HOLD} />
    </div>
  ),
};

/** Two uses of one cast: the panel lists them apart and moves each on its own; the lint panel counts one cast. */
export const TwoUsesOfOneCast: Story = {
  render: (args) => (
    <div className="demo-grid">
      <MotionScene {...args} />
      <MotionScene {...args} />
    </div>
  ),
};

/** A scene that pins its own props: the toolbar's settings still win over them. */
export const PinnedProps: Story = {
  args: { lazy: true, reducedMotion: false },
};

/** A story that sets one of the toolbar's globals itself: its scenes play as cuts, and that control is locked. */
export const ReducedMotion: Story = {
  globals: { motionReducedMotion: "always" },
};

/** A story that switches the addon off: its panels are hidden, and its scene is left alone, with its own player. */
export const Off: Story = {
  parameters: { motionControl: { disable: true } },
};
