import { MotionScene } from "@canonical/react-motion-control";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { MotionControlGlobals } from "../index.js";
import { PROFILE } from "../testing/demo.js";
import {
  CLICK,
  DRAG,
  HOLD,
  KEY,
  MOVE,
  NO_CUT,
  PHONE,
  SLIDE,
  TAP,
  TYPE,
  TYPED_FRAME,
  WHEEL,
  WIDE,
} from "../testing/scenes.js";

/**
 * One scene of every kind, side by side, to see how the toolbar's one setting, **Motion**, changes each of
 * them at once. The Motion panel lists every scene, wherever it stands on the page; a scene plays while it is
 * in view, pauses when it is scrolled out of the canvas and goes on when it comes back.
 *
 * - **System**: each scene plays as the reader's system asks, and as its own props say.
 * - **Reduced**: every step is a cut to its end, with the symbol of each interaction standing still where it
 *   acts, words arriving whole and frames coming in at full strength; the scenes still play.
 * - **Full**: every movement plays, whatever the reader's system says.
 */
const meta = {
  title: "utils/Motion control/Settings",
  component: MotionScene,
  // A docs page is left alone by the addon, so it would show what these stories say the frame leaves out.
  tags: ["!autodocs"],
  args: { scene: TAP, profile: PROFILE, children: PHONE },
  render: (args) => (
    <div className="demo-grid">
      {[TAP, HOLD, SLIDE, DRAG, TYPED_FRAME, NO_CUT].map((scene) => (
        <MotionScene key={scene.id} {...args} scene={scene} />
      ))}
      {[CLICK, MOVE, WHEEL, KEY, TYPE].map((scene) => (
        <MotionScene key={scene.id} {...args} scene={scene}>
          {WIDE}
        </MotionScene>
      ))}
    </div>
  ),
} satisfies Meta<typeof MotionScene>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Every kind at the toolbar's setting: change it to see each scene change. */
export const EveryKind: Story = {};

/**
 * Every kind as a reader who asked for reduced motion sees it: each step is a cut to its end. The story sets
 * the addon's global itself, so the toolbar's control is locked.
 */
export const AsReducedMotionSeesIt: Story = {
  globals: {
    motionControl: { reducedMotion: "always" },
  } satisfies MotionControlGlobals,
};
