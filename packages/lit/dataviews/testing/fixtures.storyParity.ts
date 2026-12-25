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
    reason: "The story listens itself, as every other chip's story does.",
  },
  {
    where: "patterns/DataViews/Renderers/DataCards",
    reacts: "title",
    own: "titleColumn",
    reason: "`title` is an attribute every HTML element has.",
  },
  {
    where:
      "patterns-dataviews-renderers-datatable--border-colour-from-the-root",
    reacts: "style",
    reason: "The story writes the host's own `style`, which is no property.",
  },
  ...[
    "caller-maximum-wins",
    "virtualized",
    "virtualized-variable-heights",
    "virtualized-keeps-focus",
  ].map((story) => ({
    where: `patterns-dataviews-renderers-datatable--${story}`,
    reacts: "tableProps",
    reason:
      "The table is styled through its part, or its host: no property reaches it.",
  })),
];
