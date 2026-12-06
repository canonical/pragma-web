import type { ComponentType, ReactNode } from "react";
import type { CardViewProps } from "../Card/types.js";
import type { ChipViewProps } from "../Chip/types.js";
import type { PrismChip_node$key } from "../graphql/index.js";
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

/** A thing a text mentions, as a site's text component receives it. */
export interface Mention {
  /** The thing's IRI. */
  readonly uri: string;
  /** Its compact name, as the graph gives it (`_meta.curie`). */
  readonly curie: string;
  /** What `<Chip node={…} />` needs to draw it. */
  readonly node: PrismChip_node$key;
}

/** What a site's text component receives: the text, and what it mentions. */
export interface TextProps {
  /** The text, exactly as the graph holds it. */
  readonly text: string;
  /**
   * The things the text mentions, for `findMention`: a seam nothing fills
   * yet. It is always empty until the contract can say which things a text
   * mentions.
   */
  readonly mentions: readonly Mention[];
}

export interface PrismProps {
  /** The site's replacements, by class: each key's components, by projection. */
  readonly overrides?: ProjectionOverrides;
  /**
   * The component that draws text from the graph, such as a description,
   * wherever the engine shows one. Without it, text is drawn as plain
   * paragraphs, with no markup read.
   */
  readonly Text?: ComponentType<TextProps>;
  readonly children?: ReactNode;
}

/** What the `Prism` provider passes down. */
export interface PrismContextValue {
  readonly overrides: ProjectionOverrides;
  readonly Text: ComponentType<TextProps> | undefined;
}
