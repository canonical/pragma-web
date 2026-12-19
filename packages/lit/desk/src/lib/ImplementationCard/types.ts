/** A piece of text with a link, such as a decision or another card. */
export interface Reference {
  label: string;
  href?: string;
}
/** One entry of a field: plain text, or text with a link. */
export type Entry = string | Reference;
/** What a field holds: one entry, or a list of them. */
export type FieldValue = Entry | readonly Entry[];

/**
 * One version of the specification of a unit of work. Approval applies to this
 * version: a card that supersedes it is a new version and needs approval again.
 *
 * The fields named here are the ones the element knows how to place. A card
 * may carry any other field as text or a list, and it is shown under its key,
 * in the order the card states its fields.
 */
export interface ImplementationCard {
  /** The unit this card specifies, by its stable id. */
  unit: string;
  /** The unit's name. */
  title?: string;
  /** Names this version within the unit. A version does not change once written. */
  version: string;
  /** What kind of work it is, such as "pull request" or "decision". */
  kind?: string;
  /** The intended observable result. */
  goal: string;
  /** Who approved this version. Without it the card authorises no work. */
  approvedBy?: string;
  /** The earlier card this one replaces, such as "version 1". The earlier card is kept. */
  supersedes?: Entry;
  /** The later card that replaces this one. A superseded card authorises no work. */
  supersededBy?: Entry;
  /** Why the work matters now. */
  rationale?: string;
  /** The changes this card authorises. */
  inScope?: readonly string[];
  /** The changes it excludes. */
  outOfScope?: readonly string[];
  /** Conditions against which the outcome can be assessed. */
  acceptance?: readonly string[];
  /** Ids of the units that come first. */
  dependsOn?: readonly string[];
  /** The decisions that govern this specification. */
  governedBy?: readonly Entry[];
  /** Decisions still needed. */
  openQuestions?: readonly string[];
  /** The expected effort and its unit, such as "3 days". */
  estimate?: string;
  /** Possible adverse outcomes. */
  risks?: readonly string[];
  /** Any other field, shown under its key or under its entry in `labels`. */
  [field: string]: FieldValue | undefined;
}

export interface ImplementationCardProps {
  /** The card to show. Without one, the element shows its own content. */
  card?: ImplementationCard;
  /** Replace the heading of any field, or name a field of your own. Unlisted fields keep their default. */
  labels?: Readonly<Record<string, string>>;
  /** Where the id of a unit leads, such as a row of a plan. Ids are plain text without it. */
  hrefFor?: (unit: string) => string;
}
