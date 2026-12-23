/** What a click says of its button and the keys held with it. */
type Click = {
  readonly button: number;
  readonly altKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
};

/**
 * Whether a click on a link asks only to follow it here: the main button,
 * with no key held that sends the address to a new tab, a new window or a
 * download, which the browser keeps. Pure.
 *
 * @param event - The click.
 * @returns Whether the click may be taken over in place.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function isPlainClick(event: Click): boolean {
  return (
    event.button === 0 &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey
  );
}
