import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ADD,
  frames,
  INTERACTIONS,
  PROFILE,
  REMOVE,
} from "../testing/fixtures.js";
import MotionSlide from "./MotionSlide.js";

/** How wide a slide is shown in the preview; it is drawn at its full size and scaled down to this. */
const PREVIEW = 960;

const meta = {
  title: "components/MotionSlide",
  component: MotionSlide,
  args: {
    scene: REMOVE,
    profile: PROFILE,
    children: frames,
    // A story is drawn and plays wherever it stands on the page, so a snapshot or a docs page never shows a
    // scene waiting to come near the viewport.
    lazy: false,
    width: 3840,
    height: 2400,
    mode: "framed",
    title: "Sliding a task away",
    caption: "A slide all the way to the end removes it, with the way back.",
  },
  argTypes: {
    width: { control: { type: "number", step: 2 } },
    height: { control: { type: "number", step: 2 } },
    mode: { control: "inline-radio", options: ["framed", "bare"] },
  },
  // A slide is drawn at its full size; the preview scales what holds it, never the slide itself.
  decorators: [
    (Story, { args }) => {
      const factor = PREVIEW / (args.width ?? 3840);
      return (
        <div
          style={{
            width: PREVIEW,
            height: (args.height ?? 2400) * factor,
            overflow: "hidden",
            outline: "1px solid #888",
          }}
        >
          <div
            style={{ transform: `scale(${factor})`, transformOrigin: "0 0" }}
          >
            <Story />
          </div>
        </div>
      );
    },
  ],
} satisfies Meta<typeof MotionSlide>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A 16:10 slide at 4K with the whole figure on it, a title over it and a caption under it. */
export const Framed: Story = {};

/** The screen alone, as large as the slide allows: the interaction is what the slide is about. */
export const Bare: Story = {
  args: { mode: "bare", title: undefined, caption: undefined },
};

/** A 16:9 slide at 1080p, bare, with the keys shown as they are pressed. */
export const KeysOnASlide: Story = {
  args: {
    scene: INTERACTIONS.typo,
    width: 1920,
    height: 1080,
    mode: "bare",
    keys: "letters",
    title: "Fixing a typo",
    caption: "Backspace shows as ⌫, so the fix is seen.",
  },
};

/** A clip on a square slide, framed. */
export const Square: Story = {
  args: {
    scene: ADD,
    width: 2160,
    height: 2160,
    title: "Adding a task",
    caption: undefined,
  },
};
