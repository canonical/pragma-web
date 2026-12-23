import type { ComponentProps } from "react";
import type { PanelFilter, QuickFilterPanelProps } from "../../types.js";

/** A quick filter whose values are typed. */
type TypedFilter = Extract<
  PanelFilter,
  { readonly kind: "number" | "date" | "text" }
>;

type OwnProps = {
  /** What is typed: a number, a date or a text. */
  readonly kind: TypedFilter["kind"];
  /** The input, as the quick filters' machine shows it. */
  readonly input: TypedFilter["inputs"][number];
  /** The id of a hint the input is described by, if any. */
  readonly hintId?: string | undefined;
  /** The commands it runs. */
  readonly filters: QuickFilterPanelProps<TypedFilter>["filters"];
};

/** The props of one typed value of a quick filter's panel. */
export type TypedInputProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps | "children">;
