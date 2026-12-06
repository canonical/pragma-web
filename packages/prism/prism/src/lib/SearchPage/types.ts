export interface SearchPageProps {
  /** Extra classes for the page's `<section>`. */
  readonly className?: string;
  /**
   * Whether the page also finds things in the graph, through its `search`
   * field, drawn as rows. Leave it off for a graph that does not serve that
   * field.
   */
  readonly graph?: boolean;
}
