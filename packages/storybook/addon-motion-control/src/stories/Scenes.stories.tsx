import {
  MotionHint,
  MotionScene,
  MotionSlide,
} from "@canonical/react-motion-control";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { PROFILE } from "../testing/demo.js";
import {
  CLICK,
  CLIP,
  CUTS,
  DRAG,
  KEY,
  NO_CUT,
  ONCE,
  PHONE,
  PRACTICE,
  TAP,
  WIDE,
} from "../testing/scenes.js";

/**
 * What a scene is made of beside its interactions: frames that cut, chapters and captions, steps that wait for
 * the reader, how it ends, how keys and presses are shown, and the other figures that play a scene, a hint
 * and a slide. The frame shows each scene's screen; its title and its caption are read in the Motion panel.
 */
const meta = {
  title: "utils/Motion control/Scenes",
  component: MotionScene,
  // A docs page is left alone by the addon, so it would show what these stories say the frame leaves out.
  tags: ["!autodocs"],
  args: { scene: CUTS, profile: PROFILE, children: PHONE },
} satisfies Meta<typeof MotionScene>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Frames alone: each comes in with a dip, so a reader sees the screen change. */
export const Cuts: Story = {};

/** `cut: "none"`: a movement drawn as a run of in-between frames, each at full strength, without a dip. */
export const NoCut: Story = { args: { scene: NO_CUT } };

/**
 * A clip: a longer journey in chapters, each step with a caption, and what it is about. The panel's caption
 * says what the clip is about and names the chapter in view; its steps group under each chapter.
 */
export const Clip: Story = { args: { scene: CLIP } };

/**
 * `practice`: the scene stops at a step marked for practice until the reader taps Sam's message on the frame.
 * The panel says it is the reader's turn, and marks the step that waits.
 */
export const Practice: Story = { args: { scene: PRACTICE, practice: true } };

/** `loop: false`: the scene plays once and stops on its last moment. */
export const PlaysOnce: Story = { args: { scene: ONCE } };

/** `keys: "letters"`: the keys as a strip of keystrokes over the field, each named key as a cap. */
export const KeysAsLetters: Story = {
  args: { scene: KEY, children: WIDE, keys: "letters" },
};

/** `outline: { click: true }`: what a click presses is outlined while it acts. */
export const OutlinedPresses: Story = {
  args: { scene: CLICK, children: WIDE, outline: { click: true } },
};

/** `MotionHint`: a small scene that plays by itself beside the thing it explains. */
export const Hint: Story = {
  render: () => (
    <div className="demo-hinted">
      <MotionHint scene={DRAG} profile={PROFILE}>
        {PHONE}
      </MotionHint>
      <p>
        Older messages are further down the inbox: roll the list up with one
        finger to reach them.
      </p>
    </div>
  ),
};

/**
 * `MotionSlide`: a scene on a slide of a deck, between the slide's own title and caption, at the slide's full
 * size, shown here at a quarter of it.
 */
export const OnASlide: Story = {
  render: () => (
    <div className="demo-slide-holder">
      <MotionSlide
        scene={TAP}
        profile={PROFILE}
        title="Opening a message"
        caption="One tap on a row opens it."
      >
        {PHONE}
      </MotionSlide>
    </div>
  ),
};
