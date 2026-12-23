/**
 * A key press as the core reads it: plain data, without the platform's
 * event or element.
 */

/** Which way the text runs where something happened. */
type TextDirection = "ltr" | "rtl";

/**
 * A key, without its DOM event. Every member but the last must be said: a
 * machine that is not told of Ctrl takes Ctrl+C for a letter.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type KeyPress = {
  readonly key: string;
  readonly shift: boolean;
  /** Ctrl, Meta or Alt was held: the key is a command, not a character. */
  readonly modified: boolean;
  /** An input method is composing: its keys confirm its candidate. */
  readonly composing: boolean;
  /**
   * Where the caret is in the text: "both" in an empty one, "inside" where a
   * left or right arrow still moves it. Null on a control without text.
   */
  readonly caret: "start" | "end" | "both" | "inside" | null;
  /** For the left and right arrows; "ltr" when left out. */
  readonly direction?: TextDirection | undefined;
};
