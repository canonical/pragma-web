interface Word {
  /** Stable identifier. Defaults to the word's unique name. */
  id?: string;
  name: string;
  /** What this noun names or what this verb does. */
  note?: string | null;
  /** Where the reader encounters it. */
  home?: string | null;
}

export interface GrammarEntity extends Word {
  /** A sign or its description, such as "■" or "its row number". */
  glyph?: string | null;
  /** The fact this sign can carry. */
  vital?: string | null;
}

export interface GrammarVerb extends Word {
  /** Entity names or identifiers. Pass [] for a movement with no object. */
  on: readonly string[];
  /** Kind of act, such as "interrogative", "view", "directive" or "declaration". */
  force?: string | null;
  /** Local family such as "saying" or "acting". Used as a filter if force is absent. */
  register?: string | null;
  key?: string | null;
  gesture?: string | null;
  hint?: string | null;
  /** Where to invoke this verb when it has no key. */
  unbound?: string | null;
}

export interface GrammarTableProps {
  hideDetails?: boolean;
  /** Column order is the supplied entity order. */
  entities: readonly GrammarEntity[];
  /** Forces and verbs within each force retain first appearance order. */
  verbs: readonly GrammarVerb[];
}
