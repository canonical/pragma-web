import type { Meta, StoryObj } from "@storybook/react-vite";
import { frames, INTERACTIONS, PROFILE } from "../testing/fixtures.js";
import MotionScene from "./MotionScene.js";

const meta = {
  title: "components/MotionScene/Interactions",
  component: MotionScene,
  // A story is drawn and plays wherever it stands on the page, so a snapshot or a docs page never shows a
  // scene waiting to come near the viewport.
  args: {
    scene: INTERACTIONS.tap,
    profile: PROFILE,
    children: frames,
    lazy: false,
  },
} satisfies Meta<typeof MotionScene>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A finger that goes down and up: a ring spreads from it. */
export const Tap: Story = { args: { scene: INTERACTIONS.tap } };

/** A finger that stays: the ring round it fills, and the task's menu opens. */
export const Hold: Story = { args: { scene: INTERACTIONS.hold } };

/** A finger moving sideways with its trail, a little or all the way, carrying what it is on. */
export const Slide: Story = { args: { scene: INTERACTIONS.slide } };

/** A finger moving up or down with its trail: the content rolls, and what the design keeps in place stays. */
export const ScrollByTouch: Story = { args: { scene: INTERACTIONS.drag } };

/** The mouse pointer, moving to what a step aims at; what it rests on shows as hovered. */
export const Pointer: Story = { args: { scene: INTERACTIONS.move } };

/** The pointer, then a small ring at its tip. */
export const Click: Story = { args: { scene: INTERACTIONS.click } };

/** The pointer and a wheel that turns: the content rolls. */
export const Wheel: Story = { args: { scene: INTERACTIONS.wheel } };

/** A keycap with the key's name. */
export const Key: Story = { args: { scene: INTERACTIONS.key } };

/** The same key in the strip of keystrokes, after the words the line holds. */
export const KeyAsLetters: Story = {
  args: { scene: INTERACTIONS.key, keys: "letters" },
};

/** Letters arriving in the frame's line, with the sign of typing. */
export const Typing: Story = { args: { scene: INTERACTIONS.type } };

/** The same typing, with the letters shown in a strip over the line as they arrive. */
export const TypingAsLetters: Story = {
  args: { scene: INTERACTIONS.type, keys: "letters" },
};

/** A named key in the strip of keystrokes: Escape after the words typed. */
export const NamedKeysAsLetters: Story = {
  args: { scene: INTERACTIONS.keys, keys: "letters" },
};

/** A typo fixed: the strip reads the keystrokes in order, Backspace by its sign, so the fix shows. */
export const Typo: Story = {
  args: { scene: INTERACTIONS.typo, keys: "letters" },
};

/** A click with what it presses outlined, as a page can ask for. */
export const ClickOutlined: Story = {
  args: { scene: INTERACTIONS.click, outline: { click: true } },
};

/** A pause: nothing is drawn. */
export const Wait: Story = { args: { scene: INTERACTIONS.wait } };
