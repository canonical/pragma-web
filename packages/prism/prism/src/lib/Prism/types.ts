import type { ComponentType, ReactNode } from "react";
import type { CardViewProps } from "../Card/types.js";
import type { ChipViewProps } from "../Chip/types.js";
import type { PageHeaderViewProps } from "../PageHeader/types.js";
import type { RowViewProps } from "../Row/types.js";

/**
 * The components that draw the things of one class, one per projection.
 * Each receives the props of the plain view it replaces, and may render that
 * view itself, around or beside its own parts.
 */
export interface ProjectionOverride {
  readonly chip?: ComponentType<ChipViewProps>;
  readonly row?: ComponentType<RowViewProps>;
  readonly card?: ComponentType<CardViewProps>;
  readonly header?: ComponentType<PageHeaderViewProps>;
}

/** The props of each projection's plain view, by its key in an override. */
export interface ProjectionViewProps {
  readonly chip: ChipViewProps;
  readonly row: RowViewProps;
  readonly card: CardViewProps;
  readonly header: PageHeaderViewProps;
}

/**
 * The site's replacements, by class: each key is a class's IRI or its
 * compact name as the graph gives it (`_meta.curie`), such as `"ds:Token"`.
 * A replacement applies to the class and its subclasses, unless a nearer
 * class has its own for the same projection.
 */
export type ProjectionOverrides = Readonly<Record<string, ProjectionOverride>>;

export interface PrismProps {
  /** The site's replacements, by class. */
  readonly overrides: ProjectionOverrides;
  readonly children?: ReactNode;
}
