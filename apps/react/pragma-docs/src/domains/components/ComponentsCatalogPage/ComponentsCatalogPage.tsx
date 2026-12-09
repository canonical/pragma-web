import { Head } from "@canonical/react-head";
import type React from "react";
import { graphql, useLazyLoadQuery } from "react-relay";
import { QueryBoundary } from "#lib/QueryBoundary";
import type { ComponentsCatalogQuery } from "#relay/__generated__/ComponentsCatalogQuery.graphql.js";
import componentsCatalogQueryNode from "#relay/__generated__/ComponentsCatalogQuery.graphql.js";
import { CatalogList } from "../CatalogList/index.js";
import { componentsCatalogVariables } from "../catalogQuery.js";
import type { ComponentsCatalogPageProps } from "./types.js";
import "../reference.css";
import "./styles.css";

/**
 * Codegen source of truth for `ComponentsCatalogQuery` — the whole page is
 * one operation: the pagination fragment's first page rides the root query
 * (see `EntityHeader` for the native-import rationale). Never invoked.
 */
const componentsCatalogQuerySource = (): unknown => graphql`
  query ComponentsCatalogQuery($count: Int!, $cursor: String) {
    ...CatalogList_query @arguments(count: $count, cursor: $cursor)
  }
`;
void componentsCatalogQuerySource;

const componentCssClassName = "ds components-catalog";

/**
 * What the five tiers are. Written here because the graph's tier records
 * carry names only (no summary, comment or definition, checked December 9);
 * the sources are the `ds:Tier` class definition, the tiers' component
 * lists and the Pragma package READMEs. Move to data once the graph has it.
 */
const TIERS_INTRODUCTION =
  "Components are grouped into tiers by where they are meant to be used. Global components are the foundation for every Canonical web application. Apps components are shared by Canonical’s applications and internal tools: navigation, toolbars, panels and status. Global/DataViews holds the search and filter controls of DataViews, Pragma’s collection views. Sites components are for Canonical’s websites, and Sites/WebComponentsPrototype is an early set of website components built as web components.";

/**
 * The data-bearing interior: ONE `useLazyLoadQuery` per page; the
 * pagination fragment fans out from the query root.
 */
const CatalogContent = (): React.ReactElement => {
  const data = useLazyLoadQuery<ComponentsCatalogQuery>(
    componentsCatalogQueryNode,
    componentsCatalogVariables(),
  );

  return <CatalogList query={data} />;
};

/**
 * The components catalog route (`/components`, key `components` — the key
 * the Rail links to). The h1 marker stays OUTSIDE the boundaries (the
 * frame suite keys the catalog canvas off `lens-components-title`), and
 * route content never suspends at Outlet level — suspension there would
 * swap the whole Shell (the PlaygroundPage precedent). The header follows
 * the entity page's: the title in the left lane, the tier introduction in
 * the reading lane. The tier filter and layout live in `CatalogList`, their
 * state in the URL (`?filters=`, `?layout=`, `?tier=`, `?tiers=`).
 */
const ComponentsCatalogPage = ({
  className,
}: ComponentsCatalogPageProps): React.ReactElement => {
  return (
    <section
      aria-labelledby="lens-components-title"
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <Head title="Components" />
      <header className="catalog-header">
        <h1 id="lens-components-title">Components</h1>
        <div className="reference-reading catalog-introduction">
          <p>{TIERS_INTRODUCTION}</p>
        </div>
      </header>
      <QueryBoundary
        error={
          <p role="alert">
            The graph query failed. Is the dev backend up? Reload to retry.
          </p>
        }
        loading={<p>Loading the catalog…</p>}
        query={componentsCatalogQueryNode}
        variables={componentsCatalogVariables()}
      >
        <CatalogContent />
      </QueryBoundary>
    </section>
  );
};

export default ComponentsCatalogPage;
