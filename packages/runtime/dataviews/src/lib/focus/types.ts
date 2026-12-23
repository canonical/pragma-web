/**
 * What moving and watching a part's focus takes: the machine that is told
 * where focus is, and when.
 */

/**
 * What is told where focus is: a machine that has `arrive` and `leave`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type FocusListener = {
  /** Focus is on the control of this id, as `data-control` carries it. */
  readonly arrive: (controlId: string) => void;
  /** Focus left. */
  readonly leave: () => void;
};

/**
 * When `moveFocus` moves it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type MoveFocusOptions = {
  /**
   * Leave focus on any control that still has it, in the part or not. One of
   * the part's that was disabled under it has lost it.
   */
  readonly onlyIfLost?: boolean | undefined;
};

/**
 * When `watchFocus` tells.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type WatchFocusOptions = {
  /**
   * Which moment a machine needs.
   *
   * Left out, a move made by a press is told once the press has landed, and
   * leaving only as focus leaves the part. The query bar and the sort panel
   * need that: what they do on hearing it could take the pressed control from
   * under the pointer.
   *
   * True, each move is told at once, in a press too: arriving on a control,
   * and leaving as focus goes to none of the part's. The quick filters need
   * that: what is typed must apply before the press that left it lands. A
   * part that carries a `data-control` of its own is left only as a whole.
   *
   * Either way, a window that loses focus leaves nothing.
   */
  readonly atOnce?: boolean | undefined;
};
