import type { ComponentProps } from "react";

type ThingLinkOwnProps = {
  /** The name of the thing's home route. */
  readonly home: string;
  /** The thing's IRI. */
  readonly uri: string;
};

export type ThingLinkProps = ThingLinkOwnProps &
  Omit<ComponentProps<"a">, keyof ThingLinkOwnProps | "href">;
