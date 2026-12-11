import type { ComponentProps, ReactNode } from "react";

type TermLinkOwnProps = {
  /** The lens's list route; a term's route is `name:term`. */
  readonly name: string;
  /** The term, by its compact name or IRI, as its route param. */
  readonly term: string;
  /** Whether the term is the one on show. */
  readonly current?: boolean;
  /** The link's text. */
  readonly children: ReactNode;
};

/** `href` is left out: the link's route decides it. */
export type TermLinkProps = TermLinkOwnProps &
  Omit<ComponentProps<"a">, keyof TermLinkOwnProps | "href">;
