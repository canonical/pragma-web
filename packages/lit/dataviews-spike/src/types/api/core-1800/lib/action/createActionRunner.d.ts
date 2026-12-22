import { type Source } from "../source/index.js";
import type { ActionRunner } from "./types.js";
/**
 * Create the action runner a provider binds to its own source as its `actions`
 * port; a provider given none ships none of it. A run settles every target it
 * captured, and rejects an undeclared action or one addressing nothing or too
 * much.
 *
 * @note Impure by design: a run calls the source's action port and edits the
 * provider's selection with the outcome.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createActionRunner(source: Pick<Source, "capabilities" | "runAction">): ActionRunner;
