import { MotionScene } from "@canonical/react-motion-control";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { PROFILE } from "../testing/demo.js";
import {
  CLICK,
  DRAG,
  HOLD,
  KEY,
  MOVE,
  PHONE,
  SLIDE,
  SLIDE_SHORT,
  TAP,
  TYPE,
  TYPED_FRAME,
  WAIT,
  WHEEL,
  WIDE,
} from "../testing/scenes.js";

/**
 * Every kind of step a scene plays, one story each, over the frames of a small mail application on a phone and
 * its projects on a wide screen. Each interaction is drawn with its own symbol; the Motion panel names each
 * step by its kind.
 */
const meta = {
  title: "utils/Motion control/Actions",
  component: MotionScene,
  // A docs page is left alone by the addon, so it would show what these stories say the frame leaves out.
  tags: ["!autodocs"],
  args: { scene: TAP, profile: PROFILE, children: PHONE },
} satisfies Meta<typeof MotionScene>;

export default meta;

type Story = StoryObj<typeof meta>;

/** `tap`: a finger, down and up, on a message, which opens. */
export const Tap: Story = {};

/** `hold`: a finger that stays while its ring fills; a sheet of choices follows, and a tap picks one. */
export const Hold: Story = { args: { scene: HOLD } };

/** `slide` all the way to the end (`depth: "deep"`): the row goes with the finger, and the message is archived. */
export const Slide: Story = { args: { scene: SLIDE } };

/** `slide` a little to the start (`depth: "short"`): the row uncovers Archive and Delete, and a tap deletes. */
export const SlideALittle: Story = { args: { scene: SLIDE_SHORT } };

/** `drag`, a scroll by touch: a finger rolls the list up by `dy`, and the next frame shows it rolled. */
export const ScrollByTouch: Story = { args: { scene: DRAG } };

/** `move`, the pointer: it rests on a row and on a link, and each answers with its own `:hover` style. */
export const Pointer: Story = { args: { scene: MOVE, children: WIDE } };

/** `click`: the pointer, and a ring at its tip, on a button that opens a dialog. */
export const Click: Story = { args: { scene: CLICK, children: WIDE } };

/** `wheel`: the pointer over the table and a wheel that turns, rolling the rows under their heading. */
export const Wheel: Story = { args: { scene: WHEEL, children: WIDE } };

/** `key`: a keycap with the key's name. Backspace takes back the last letter of the search; Enter runs it. */
export const Key: Story = { args: { scene: KEY, children: WIDE } };

/** `type`, with words of its own: they arrive at the end of the field, letter by letter, then Enter sends them. */
export const Typing: Story = { args: { scene: TYPE, children: WIDE } };

/** A frame with `type: true`: the frame's own words arrive in its empty field before it holds. */
export const TypedFrame: Story = { args: { scene: TYPED_FRAME } };

/** `wait`: nothing is drawn while the application works; the scene holds between two frames. */
export const Wait: Story = { args: { scene: WAIT, children: WIDE } };
