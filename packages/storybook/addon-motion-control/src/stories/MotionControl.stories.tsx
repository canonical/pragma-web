import { MotionScene } from "@canonical/react-motion-control";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { frames, TURN_OFF, TURN_ON } from "../testing/fixtures.js";

/**
 * A scene the addon reaches with no props of its own: the Motion panel plays, pauses, steps, scrubs, changes
 * the speed of and records the scene; the Motion lint panel checks its cast; the toolbar plays it as cuts or
 * only near the viewport.
 */
const meta = {
  title: "utils/Motion control",
  component: MotionScene,
  args: { scene: TURN_ON, children: frames },
} satisfies Meta<typeof MotionScene>;

export default meta;

type Story = StoryObj<typeof meta>;

/** One scene: the panel moves it, the lint panel checks it. */
export const Default: Story = {};

/** Two scenes in one story: the panel offers a choice of them, and the lint panel checks both casts. */
export const TwoScenes: Story = {
  render: (args) => (
    <>
      <MotionScene {...args} />
      <MotionScene {...args} scene={TURN_OFF} />
    </>
  ),
};
