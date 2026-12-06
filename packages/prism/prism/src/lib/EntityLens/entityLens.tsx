import { group, route, wrapper } from "@canonical/router-core";
import type { ReactElement, ReactNode } from "react";
import { readEnvironment } from "../Answer/index.js";
import {
  type PrismEntityListQuery,
  type PrismEntityQuery,
  prismEntityListQuery,
  prismEntityQuery,
} from "../graphql/index.js";
import { warmQuery } from "../warmQuery/index.js";
import EntityItem from "./EntityItem.js";
import EntityList from "./EntityList.js";
import EntitySections from "./EntitySections.js";
import type {
  EntityLensOptions,
  EntityLensRoutes,
  EntityView,
  EntityViews,
  EntityWarm,
} from "./types.js";
import { factsView } from "./views.js";

const DEFAULT_VIEWS = { facts: factsView } as const;

/** Every warm a view needs: its own, or each of its sections'. */
const readWarms = (view: EntityView): readonly EntityWarm[] =>
  "sections" in view
    ? view.sections.flatMap(({ warm }) => (warm ? [warm] : []))
    : view.warm
      ? [view.warm]
      : [];

/**
 * The routes of a lens over a class of things: a list route that lists the
 * things of the class, and one route per view of a thing, all under one
 * router wrapper that draws the thing's header and the list of its views, so
 * the header stays mounted while the reader moves between views. Spread the
 * routes into the site's route table.
 *
 * The list route is `name` at `url`, with `meta.lens`. A view's route is
 * `name:view`: the first view at `url/:uri`, the others at `url/:uri/view`,
 * each naming the list in `meta.lensOf`; the first is the class's home. The
 * list and the header are warmed by the routes, and each view by its own
 * `warm`, so the server renders all of it.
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
  const entries = Object.entries(views ?? DEFAULT_VIEWS);
  // The routes are built over plain strings; their types are restated below.
  const base: string = url;

  if (entries.length === 0) {
    throw new Error(`The entity lens "${name}" has no views.`);
  }

  const item = wrapper<ReactElement>({
    id: `prism-entity:${name}`,
    component: ({ children }: { readonly children: ReactNode }) => (
      <EntityItem name={name} views={entries}>
        {children}
      </EntityItem>
    ),
    warm: ({ uri }, { context, signal }) =>
      warmQuery<PrismEntityQuery>(
        readEnvironment(context),
        prismEntityQuery,
        { uri: String(uri) },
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
      content: () => <EntityList classId={classId} label={lens.label} />,
      warm: (_params, _search, { context, signal }) =>
        warmQuery<PrismEntityListQuery>(
          readEnvironment(context),
          prismEntityListQuery,
          { class: classId },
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
