import { MotionScene } from "@canonical/react-motion-control";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { MotionControlParameters } from "../index.js";
import { PROFILE } from "../testing/demo.js";
import { HOLD, PHONE, TAP } from "../testing/scenes.js";

/**
 * What the addon does for a story, with no props of the story's own. The frame shows each scene's screen alone:
 * the Motion panel is its player. It names the scene, reads the caption of the step in view, plays, pauses,
 * steps, scrubs, loops, changes the speed of and records it. The Motion lint panel checks its cast, and the
 * toolbar plays it as cuts, for reduced motion.
 */
const meta = {
  title: "utils/Motion control/Addon",
  component: MotionScene,
  // A docs page is left alone by the addon, so it would show what these stories say the frame leaves out.
  tags: ["!autodocs"],
  args: { scene: TAP, profile: PROFILE, children: PHONE },
} satisfies Meta<typeof MotionScene>;

export default meta;

type Story = StoryObj<typeof meta>;

/** One scene: the frame shows its screen, the panel names it, reads its caption and plays it, and the lint panel checks it. */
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

/**
 * A scene that pins its own props: it asks to work only near the viewport and to play in full motion. The
 * panel still lists it at once, and the toolbar's reduced motion still wins over its own.
 */
export const PinnedProps: Story = {
  args: { lazy: true, reducedMotion: false },
};

/**
 * A story that switches the addon off: its panels and the toolbar's control are gone, and its scene is left
 * alone. Left alone, the scene plays, so no two snapshots of it are alike: the story is left out of Chromatic.
 */
export const Off: Story = {
  parameters: {
    motionControl: { disable: true },
    chromatic: { disableSnapshot: true },
  } satisfies MotionControlParameters,
};
