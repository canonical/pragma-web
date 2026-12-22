import type { ViewCommandQueue, ViewCommandQueueConfig } from "./types.js";
/**
 * Create the session's command queue: commands run one at a time, in call
 * order, each prepared when its turn comes and settled to an outcome. A
 * refused name is answered to its caller and never published — it is the
 * name form's to show. A command still in flight when the generation moves
 * answers its caller and changes nothing. A listener that throws rejects
 * its own command, never the next one.
 *
 * @note Impure by design: the queue holds the chain of commands and the
 * generation they run in.
 */
export default function createCommandQueue(config: ViewCommandQueueConfig): ViewCommandQueue;
