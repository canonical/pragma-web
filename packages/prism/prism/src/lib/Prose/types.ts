import type { ComponentProps } from "react";
import type { PrismProse_mentions$key } from "../graphql/index.js";

type ProseOwnProps = {
  /** The text, in plain Markdown, as the graph holds it. */
  readonly children: string;
  /**
   * The things the text mentions, spread from the engine's
   * `PrismProse_mentions` fragment. A link whose target is one of them, by
   * its IRI or its compact name, is drawn as that thing's chip.
   */
  readonly mentions?: PrismProse_mentions$key | null;
};

export type ProseProps = ProseOwnProps &
  Omit<ComponentProps<"div">, keyof ProseOwnProps>;
