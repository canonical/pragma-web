/** A decision that governs a card, with a link to it when there is one. */
export interface Ruling {
  label: string;
  href?: string;
}

/**
 * One version of the specification of a unit of work. Approval applies to this
 * version: an amended card is a new version and needs approval again.
 */
export interface ImplementationCard {
  /** The unit this card specifies, by its stable id. */
  unit: string;
  /** The unit's name. */
  title?: string;
  /** Names this version within the unit. A version does not change once written. */
  version: string;
  /** The intended observable result. */
  goal: string;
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
  governedBy?: readonly (Ruling | string)[];
  /** Decisions still needed. */
  openQuestions?: readonly string[];
  /** The expected effort and its unit, such as "3 days". */
  estimate?: string;
  /** Possible adverse outcomes. */
  risks?: readonly string[];
  /** Who approved this version. Without it the card authorises no work. */
  approvedBy?: string;
  /** The version this card amends, when it is an amendment. */
  amends?: string;
}

export interface ImplementationCardProps {
  /** The card to show. Without one, the element shows its own content. */
  card?: ImplementationCard;
  /** Where the id of a unit leads, such as a row of a plan. Ids are plain text without it. */
  hrefFor?: (unit: string) => string;
}
