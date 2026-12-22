import type { PreferenceWriter, PreferenceWriterConfig } from "./types.js";
/**
 * Create the write-behind every presentation change goes through. A change
 * is applied to its layer at once and gathered by target; the gathered
 * patches are written `WRITE_DELAY` after the last change of a burst, or
 * `WRITE_DEADLINE` after its first while changes keep coming, and on
 * demand through `flush`. A clear removes a scope's keys from a layer at
 * once, drops the changes in it still gathering, and is sent as one call
 * of the store's own clear. Each key is marked sent, then
 * written or failed — only while the change that sent it still owns the
 * key — and the presentation is told to publish after every settlement. A
 * write the store answers `missing` is final: the view is gone, so the
 * change is neither kept nor retried, and the presentation forgets it.
 *
 * @note Impure by design: the writer holds the changes gathering to be
 * written and the timer that writes them, and reads the clock.
 */
export default function createPreferenceWriter(config: PreferenceWriterConfig): PreferenceWriter;
