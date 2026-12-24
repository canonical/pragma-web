import spellFrameAddress from "./spellFrameAddress.js";

/**
 * Follow an address the server's markup spells within the frame, so the
 * story draws the page that address leads to.
 *
 * @param search - The search of the address followed.
 * @note Impure: navigates the frame.
 */
export default function followInFrame(search: string): void {
  window.location.assign(spellFrameAddress(window.location.href, search));
}
