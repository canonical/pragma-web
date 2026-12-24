/** How one story's builder starts. */
export type QueryBuilderConfig = {
  /** The clauses the builder starts on, as canonical query text. */
  readonly initial?: string;
  /** The field's width; its container's by default. */
  readonly inlineSize?: string;
};
