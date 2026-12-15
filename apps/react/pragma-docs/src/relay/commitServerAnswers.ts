import {
  type ConcreteRequest,
  createOperationDescriptor,
  type Disposable,
  type Environment,
  type PayloadData,
} from "relay-runtime";
import type { ReplayRecords } from "./types.js";

/**
 * Every query's compiled artifact, by file; Relay names each artifact after
 * its operation. The pages and routes import each one already, so this adds
 * no code to the bundle.
 */
const queryArtifacts = import.meta.glob<ConcreteRequest>(
  "./__generated__/*Query.graphql.ts",
  { eager: true, import: "default" },
);

/**
 * Writes the answers the server sent with the page into the browser's store,
 * in the order the server received them, before the page hydrates. The
 * first render then reads what the server's render read, every page of a
 * paginated list included, and suspends on nothing. Answered only as each
 * operation is requested, the store would hold less than the server's did:
 * a route's `warm` does not run on hydration, so a list would have only its
 * first page, and the first render would differ from the server's HTML.
 *
 * An answer it cannot write (no compiled query by its name, or no data) is
 * left to the replay, as before. Each written operation stays retained
 * until `releaseOn` aborts, so nothing collects it before the page that
 * reads it retains it.
 */
export default function commitServerAnswers(
  environment: Environment,
  records: ReplayRecords,
  { releaseOn }: { readonly releaseOn?: AbortSignal } = {},
): void {
  const retained: Disposable[] = [];

  for (const record of records) {
    const request =
      record.operation.kind === "query"
        ? queryArtifacts[`./__generated__/${record.operation.name}.graphql.ts`]
        : undefined;
    const { data } = record.payload as { readonly data?: unknown };
    if (!request || data === null || typeof data !== "object") continue;

    try {
      const operation = createOperationDescriptor(
        request,
        record.variables ?? {},
      );
      environment.commitPayload(operation, data as PayloadData);
      retained.push(environment.retain(operation));
    } catch {
      // The replay still answers this operation when the page asks for it.
    }
  }

  if (!releaseOn || retained.length === 0) return;
  const release = (): void => {
    for (const disposable of retained.splice(0)) disposable.dispose();
  };
  if (releaseOn.aborted) release();
  else releaseOn.addEventListener("abort", release, { once: true });
}
