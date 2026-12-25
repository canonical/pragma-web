/**
 * Run something as the browser next draws.
 *
 * @param run - What to run, once.
 * @returns What calls it off, which does nothing once it has run.
 * @note Impure: asks the page for an animation frame.
 */
export default function requestFrame(run: () => void): () => void {
  const frame = requestAnimationFrame(run);
  return () => cancelAnimationFrame(frame);
}
