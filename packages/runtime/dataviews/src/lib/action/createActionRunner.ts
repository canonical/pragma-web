import {
  copyCapabilities,
  describeError,
  pluralize,
  type Source,
} from "../source/index.js";
import createActionRun from "./createActionRun.js";
import type { ActionOutcome, ActionRunner } from "./types.js";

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
export default function createActionRunner(
  source: Pick<Source, "capabilities" | "runAction">,
): ActionRunner {
  // Copied once, as the provider copies them: what a run checks against
  // cannot change under it.
  const capabilities = copyCapabilities(source.capabilities);
  const run: ActionRunner["run"] = async (request, selection) => {
    const runner = source.runAction;
    if (runner === undefined) {
      throw new Error("this source runs no actions");
    }
    const declared = Object.hasOwn(capabilities.actions, request.action)
      ? capabilities.actions[request.action]
      : undefined;
    if (declared === undefined) {
      throw new Error(`this source declares no "${request.action}" action`);
    }
    const revision = selection.state.get().revision;
    const targets = request.targets ?? [...selection.state.get().ids];
    if (targets.length === 0) {
      throw new Error(`"${request.action}" addresses no record`);
    }
    const { limit } = declared;
    if (limit !== null && targets.length > limit) {
      throw new Error(
        `"${request.action}" addresses at most ${pluralize(limit, "record")} at a time`,
      );
    }
    const record = createActionRun({
      targets,
      payload: request.payload,
      selectionRevision: revision,
    });
    const captured = record.state.targets;
    let outcomes: readonly ActionOutcome[];
    try {
      outcomes = await runner({
        action: request.action,
        targets: { kind: "explicit", ids: captured },
        payload: request.payload,
      });
    } catch (error) {
      const reason = describeError(error);
      outcomes = captured.map((target) => ({
        target,
        status: "failed" as const,
        reason,
      }));
    }
    record.recordOutcomes(outcomes);
    const unreported = record.state.remaining;
    if (unreported.length > 0) {
      record.recordOutcomes(
        unreported.map((target) => ({
          target,
          status: "failed" as const,
          reason: "the source reported no outcome",
        })),
      );
    }
    selection.remove(record.state.succeeded);
    return record.settle();
  };
  return Object.freeze({ run });
}
