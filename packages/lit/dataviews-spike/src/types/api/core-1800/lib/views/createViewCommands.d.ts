import type { ViewCommands, ViewCommandsConfig } from "./types.js";
/**
 * Create the five saved-view commands over one session: open, save, save
 * as, rename and remove. Each is prepared when its turn in the queue comes
 * — refused at once for a missing view or a bad name, or run against the
 * store — and settles by moving the session's baseline and open view.
 *
 * @note Impure by design: the commands hold the draft of a creation whose
 * outcome never arrived, to retry it under the same id.
 */
export default function createViewCommands(config: ViewCommandsConfig): ViewCommands;
