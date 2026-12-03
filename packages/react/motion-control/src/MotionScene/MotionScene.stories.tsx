import type { Meta, StoryObj } from "@storybook/react-vite";
import { ADD, frames, PROFILE, REMOVE, WEEK } from "../testing/fixtures.js";
import MotionScene from "./MotionScene.js";

const meta = {
  title: "components/MotionScene",
  component: MotionScene,
  args: { scene: REMOVE, profile: PROFILE, children: frames },
} satisfies Meta<typeof MotionScene>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A scene in the page: a gesture, drawn over the application's own list. */
export const Default: Story = {};

/** A clip: several chapters, typed words, and a key. */
export const Clip: Story = { args: { scene: ADD } };

/** A longer clip: four chapters, most kinds of interaction, and the keys shown as letters. */
export const LongClip: Story = { args: { scene: WEEK, keys: "letters" } };

/** The keys themselves: a strip over the line with the letters as they arrive, then Enter as a cap. */
export const KeysAsLetters: Story = { args: { scene: ADD, keys: "letters" } };

/** The title as the first row of the panel under the screen. */
export const TitleBelow: Story = { args: { titlePlace: "below" } };

/** Only the screen, the caption's words and the bar with its time. */
export const PartsHidden: Story = {
  args: {
    show: {
      title: { kind: false, menu: false },
      caption: { code: false, count: false },
      timeline: { steps: false, speed: false },
    },
  },
};

/** For practice: the clip stops at its tap and waits for a press on the line. */
export const Practice: Story = { args: { scene: ADD, practice: true } };

/** Other speeds than half, as written and double. */
export const OtherSpeeds: Story = { args: { speeds: [0.25, 4] } };

/** Plays once and stops on its last moment; Loop in the menu turns playing again back on. */
export const PlaysOnce: Story = { args: { scene: ADD, loop: false } };
