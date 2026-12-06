import type { ComponentProps } from "react";

/** The params of a route named at run time: each a string. */
export type ParamsByName = Readonly<Record<string, string>>;

type LinkByNameOwnProps = {
  /** The name of the route, read at run time. */
  readonly to: string;
  /** Its params. */
  readonly params: ParamsByName;
  /** Its search params, if any. */
  readonly search?: Readonly<Record<string, string>>;
};

export type LinkByNameProps = LinkByNameOwnProps &
  Omit<ComponentProps<"a">, keyof LinkByNameOwnProps | "href">;

/** What `navigateByName` needs of the router. */
export type NavigateByName = (
  name: string,
  options: { readonly params: ParamsByName },
) => unknown;
