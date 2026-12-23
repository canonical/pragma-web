import type {
  PredicateOperator,
  QueryGroup,
  SchemaFieldDefinition,
  SourceRefusal,
} from "@canonical/dataviews-core";
import type { PlacedConjunct } from "@canonical/dataviews-core/bindings";
import type { ComponentProps } from "react";

type OwnProps = {
  readonly definition: Extract<
    SchemaFieldDefinition,
    { readonly kind: "number" | "date" | "text" }
  >;
  /** The address the value applies at, with the field's. */
  readonly operator: PredicateOperator;
  /** The input's label. */
  readonly label: string;
  /** The field's first conjunct at the address, if one stands. */
  readonly standing: PlacedConjunct | undefined;
  /** The id of a hint the input is described by, if any. */
  readonly hintId?: string | undefined;
  readonly group: QueryGroup;
  /** Whether the input carries the name the wire spells its clause by. */
  readonly named: boolean;
  /**
   * Hear a commit's outcome: the refusals of the query it asked for, empty
   * when it applied.
   */
  readonly onCommit: (refusals: readonly SourceRefusal[]) => void;
  /** Say why a typed value cannot apply. */
  readonly onInvalid: (message: string) => void;
};

/** The props of one typed value of a quick filter's panel. */
export type TypedInputProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps | "children">;
