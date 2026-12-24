import type { Locator, Page } from "playwright/test";
import createComposedTree from "./createComposedTree.js";
import type { ComposedTree } from "./types.js";

/** What is sent to the page: both functions as their source, and the data. */
type Sent<TArg> = readonly [make: string, read: string, arg: TArg];

/**
 * Run in the page: the readers are made there, then the walk's own code.
 * A page hands it what was sent; a locator, its element first.
 */
const runInPage = <TArg, TResult>(
  first: Element | Sent<TArg>,
  second?: Sent<TArg>,
): TResult => {
  const element = second === undefined ? undefined : (first as Element);
  const [make, read, arg] = second ?? (first as Sent<TArg>);
  // A function crosses to the page as its source, as Playwright sends its own.
  // biome-ignore lint/security/noGlobalEval: the source is the walk's own code
  const revive = (source: string): unknown => (0, eval)(`(${source})`);
  const tree = (revive(make) as () => unknown)();
  return (
    revive(read) as (tree: unknown, arg: TArg, element?: Element) => TResult
  )(tree, arg, element);
};

/**
 * Run a walk's code in the page, with the readers of the composed tree: what
 * it reads of the document it reads through every open shadow root.
 *
 * @param target - The page, or a locator, whose element the code then takes
 * as its third argument.
 * @param read - The code, sent to the page as its source: it reads nothing
 * outside itself but its arguments.
 * @param arg - What it is given; anything a page can be sent.
 * @returns What the code answers.
 * @note Impure: evaluates in the page.
 */
export default function readPage<TArg, TResult>(
  target: Page | Locator,
  read: (
    tree: ComposedTree,
    arg: TArg,
    element: HTMLElement,
  ) => TResult | Promise<TResult>,
  arg?: TArg,
): Promise<TResult> {
  const sent = [createComposedTree.toString(), read.toString(), arg] as const;
  // Both evaluate the same way: a locator hands the code its element first.
  return (target as Page).evaluate(
    runInPage as (sent: unknown) => TResult,
    sent,
  );
}
