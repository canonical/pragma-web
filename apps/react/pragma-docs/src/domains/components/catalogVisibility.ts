/**
 * Which components the catalog and the side navigation's tier lists leave
 * out because another component already presents them: parts of a
 * component and family members that specialize one. They stay reachable at
 * their own address; the parent's page surfaces them in its Anatomy
 * section, and the side navigation nests them under the parent while the
 * reader is on the parent or on one of them. Every rule is here, so both can
 * show them again by emptying the list. Server-safe: no React, no CSS.
 */

/** The facts the rules read, per component, from the catalog query. */
export interface CatalogStructure {
  readonly uri: string;
  readonly curie: string;
  /** The URIs the graph lists as this component's subcomponents. */
  readonly subcomponentUris: readonly string[];
  /** Whether the graph says this component inherits from another. */
  readonly inherits: boolean;
}

/** One reason to leave a component out, with the name the report uses. */
export interface CatalogHideRule {
  readonly id: string;
  readonly hides: (
    entry: CatalogStructure,
    all: readonly CatalogStructure[],
  ) => boolean;
}

/** `ds:global.component.code_snippet-content` → `ds:global.component.code_snippet`. */
const partParentCurie = (curie: string): string | undefined => {
  const match = /^(.+\.component\.[^.-]+)-[^.]+$/.exec(curie);
  return match?.[1];
};

/**
 * The entries the part convention (`<parent>-<part>`) names as parts of the
 * component with this CURIE: CodeSnippet's Content and Header, which the
 * graph does not list among its subcomponents.
 */
export const namedPartsOf = <T extends { readonly curie: string }>(
  parentCurie: string,
  all: readonly T[],
): T[] => all.filter((entry) => partParentCurie(entry.curie) === parentCurie);

export const CATALOG_HIDE_RULES: readonly CatalogHideRule[] = [
  {
    // A component the graph lists among another component's subcomponents.
    id: "subcomponent",
    hides: (entry, all) =>
      all.some(
        (other) =>
          other.uri !== entry.uri && other.subcomponentUris.includes(entry.uri),
      ),
  },
  {
    // A part named by the graph's part convention, `<parent>-<part>` (the
    // convention its subcomponent CURIEs use), whose parent is in the
    // catalog: CodeSnippet.Content and CodeSnippet.Header.
    id: "named-part",
    hides: (entry, all) => {
      const parent = partParentCurie(entry.curie);
      return (
        parent !== undefined && all.some((other) => other.curie === parent)
      );
    },
  },
  {
    // A family member: `inheritsFroms` names the component it specializes
    // (DropdownButton, IconButton and FilterButton specialize Button;
    // DataTooltip specializes Tooltip).
    id: "specializes",
    hides: (entry) => entry.inherits,
  },
];

/** The URIs the catalog leaves out, each with the first rule that hid it. */
export const hiddenFromCatalog = (
  all: readonly CatalogStructure[],
): ReadonlyMap<string, string> => {
  const hidden = new Map<string, string>();
  for (const entry of all) {
    const rule = CATALOG_HIDE_RULES.find((candidate) =>
      candidate.hides(entry, all),
    );
    if (rule) hidden.set(entry.uri, rule.id);
  }
  return hidden;
};
