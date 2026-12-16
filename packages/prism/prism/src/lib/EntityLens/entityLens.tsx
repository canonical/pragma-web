import { group, route, wrapper } from "@canonical/router-core";
import type { ReactElement, ReactNode } from "react";
import {
  type PrismEntityListQuery,
  type PrismEntityQuery,
  prismEntityListQuery,
  prismEntityQuery,
} from "../graphql/index.js";
import { readEnvironment, warmFound, warmQuery } from "../warmQuery/index.js";
import { EntityItem, EntityList, EntitySections } from "./common/index.js";
import entityListSearch from "./entityListSearch.js";
import factsView from "./factsView.js";
import readPageVariables from "./readPageVariables.js";
import readViews from "./readViews.js";
import readWarms from "./readWarms.js";
import type {
  EntityLensOptions,
  EntityLensRoutes,
  EntityViews,
} from "./types.js";

const DEFAULT_VIEWS = { facts: factsView } as const;

/**
 * The routes of a lens over a class of things: a list route that lists the
 * things of the class a page at a time, and one route per view of a thing,
 * all views under one router wrapper that draws the thing's header and the
 * list of its views, so the header stays mounted while the reader moves
 * between views. Spread the routes into the site's route table.
 *
 * The list route is `name` at `url`, with `meta.lens`; its `after` or
 * `before` search param names the page by the graph's cursor. A view's route
 * is `name:view`: the first view at `url/:uri`, the others at
 * `url/:uri/view`, in the order the views are declared, each naming the list
 * in `meta.lensOf`; the first is the class's home. The routes' `warm` fetch
 * the page, the header and each view, so the server renders all of it, and
 * a thing the graph does not have answers 404.
 *
 * @throws When there is no view, or a view's key is not lower case letters,
 *   digits and hyphens starting with a letter.
 */
export default function entityLens<
  const TName extends string,
  const TUrl extends string,
  const TViews extends EntityViews = typeof DEFAULT_VIEWS,
>({
  name,
  url,
  class: classId,
  lens,
  views,
}: EntityLensOptions<TName, TUrl, TViews>): EntityLensRoutes<
  TName,
  TUrl,
  TViews
> {
  const entries = readViews(name, views ?? DEFAULT_VIEWS);
  // The routes are built over plain strings; their types are restated below.
  const base: string = url;

  const item = wrapper<ReactElement>({
    id: `prism-entity:${name}`,
    component: ({ children }: { readonly children: ReactNode }) => (
      <EntityItem name={name} views={entries}>
        {children}
      </EntityItem>
    ),
    warm: ({ uri }, { context, signal }) =>
      warmFound<PrismEntityQuery>(
        readEnvironment(context),
        prismEntityQuery,
        { uri: String(uri) },
        ({ node }) => node != null,
        { signal },
      ),
  });

  const viewRoutes = Object.fromEntries(
    entries.map(([key, view], index) => {
      const warms = readWarms(view);

      return [
        `${name}:${key}`,
        route({
          url: index === 0 ? `${base}/:uri` : `${base}/:uri/${key}`,
          content: ({ params }) =>
            "sections" in view ? (
              <EntitySections
                sections={view.sections}
                uri={String(params.uri)}
              />
            ) : (
              <view.content uri={String(params.uri)} />
            ),
          warm: (params, _search, { context, signal }) =>
            Promise.all(
              warms.map((warm) =>
                warm(String(params.uri), {
                  environment: readEnvironment(context),
                  signal,
                }),
              ),
            ).then(() => undefined),
          meta:
            index === 0 ? { lensOf: name, home: classId } : { lensOf: name },
        }),
      ];
    }),
  );

  const routes = {
    [name]: route({
      url: base,
      search: entityListSearch,
      content: ({ search }) => (
        <EntityList
          classId={classId}
          label={lens.label}
          name={name}
          search={search}
        />
      ),
      warm: (_params, search, { context, signal }) =>
        warmQuery<PrismEntityListQuery>(
          readEnvironment(context),
          prismEntityListQuery,
          readPageVariables(classId, search),
          { signal },
        ),
      meta: { lens },
    }),
    ...group(item, viewRoutes),
  };

  // The keys are built from `name` and the view keys, which TypeScript
  // cannot follow through `Object.fromEntries`.
  return routes as unknown as EntityLensRoutes<TName, TUrl, TViews>;
}
