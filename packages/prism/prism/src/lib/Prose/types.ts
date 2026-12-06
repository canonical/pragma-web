import type { ComponentProps } from "react";

type ProseOwnProps = {
  /** The text, exactly as the graph holds it. */
  readonly children: string;
};

export type ProseProps = ProseOwnProps &
  Omit<ComponentProps<"div">, keyof ProseOwnProps>;
