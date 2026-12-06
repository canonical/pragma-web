import { MotionScene } from "@canonical/react-motion-control";
import type { Meta, StoryObj } from "@storybook/react-vite";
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
 * One scene of every kind, side by side, to see how the toolbar's settings change each of them at once:
 *
 * - **Motion**: Reduced motion makes every step a cut to its end, with the symbol of each interaction standing
 *   still where it acts, words arriving whole and frames coming in at full strength; the scenes still play.
 *   Full motion plays every movement, whatever the reader's system says.
 * - **Where scenes play**: Only near the viewport pauses a scene that leaves the canvas and goes on when it
 *   comes back; Everywhere plays every scene wherever it stands. A scene that works near the viewport is laid
 *   out once it comes within a canvas's height of it, and joins the Motion panel's list then; Everywhere lists
 *   them all at once.
 * - **Player in the frame**: shows each scene's own controls and menu under its caption, beside the Motion
 *   panel, which chooses among the scenes.
 */
const meta = {
  title: "utils/Motion control/Settings",
  component: MotionScene,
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

/** Every kind at the toolbar's settings: change them to see each scene change. */
export const EveryKind: Story = {};

/** Every kind as a reader who asked for reduced motion sees it: each step is a cut to its end. */
export const AsReducedMotionSeesIt: Story = {
  globals: { motionReducedMotion: "always" },
};

/** Every kind only near the viewport: a scene scrolled out of the canvas pauses, and goes on when it is back. */
export const OnlyNearTheViewport: Story = {
  globals: { motionLazy: "near" },
};

/** Every kind with its own player in the frame as well as in the panel. */
export const WithThePlayerInTheFrame: Story = {
  globals: { motionFramePlayer: "shown" },
};
