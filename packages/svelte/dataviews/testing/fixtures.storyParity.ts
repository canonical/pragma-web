/** An arg a story states in React and not here, or under another name here. */
export type ArgDifference = {
  /** The story's id, or a title, for every story under it. */
  readonly where: string;
  /** React's name for it. */
  readonly reacts: string;
  /** The name here, where there is one. */
  readonly own?: string;
  readonly reason: string;
};

/**
 * Every difference between the args React's stories start with and the args
 * of the same stories here. Titles, names and order have none.
 */
export const argDifferences: readonly ArgDifference[] = [
  ...[
    "components/QueryChip",
    "components-filterbutton--disabled",
    "groups/QueryChips",
  ].map((where) => ({
    where,
    reacts: "children",
    reason: "What React passes as children, the story writes in its template.",
  })),
  {
    where: "components-querychip--rtl",
    reacts: "onRemove",
    own: "onremove",
    reason: "A callback is spelled as Svelte spells an element's own.",
  },
];
