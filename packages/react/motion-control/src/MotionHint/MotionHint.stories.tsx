import type { Meta, StoryObj } from "@storybook/react-vite";
import { frames, PROFILE, REMOVE } from "../testing/fixtures.js";
import MotionHint from "./MotionHint.js";

const meta = {
  title: "components/MotionHint",
  component: MotionHint,
  args: { scene: REMOVE, profile: PROFILE, children: frames },
} satisfies Meta<typeof MotionHint>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A hint beside the thing it explains: the screen and the words of its caption. */
export const Default: Story = {};
