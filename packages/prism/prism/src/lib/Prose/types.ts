import type { ComponentProps } from "react";
import type { PrismProse_mentions$key } from "../graphql/index.js";

type ProseOwnProps = {
  /** The text, exactly as the graph holds it. */
  readonly children: string;
  /**
   * The things the text mentions, spread from the engine's
   * `PrismProse_mentions` fragment, for the site's text component.
   */
  readonly mentions?: PrismProse_mentions$key | null;
};

export type ProseProps = ProseOwnProps &
  Omit<ComponentProps<"div">, keyof ProseOwnProps>;
