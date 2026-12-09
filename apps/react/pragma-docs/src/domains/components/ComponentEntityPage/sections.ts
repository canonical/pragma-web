import type { PageContents, PageSection } from "#lib/SiteNavigation";
import type { ComponentEntityQuery } from "#relay/__generated__/ComponentEntityQuery.graphql.js";
import {
  componentEntityQueryNode,
  componentEntityVariables,
} from "../entityQuery.js";
import { buttonFamilies } from "./ButtonExamples.js";
import { anatomyRelations } from "./relatedNodes.js";

type Component = NonNullable<ComponentEntityQuery["response"]["component"]>;

/**
 * The sections the entity page renders for a component, in page order, by
 * the ids of their headings. The page and the side navigation's in-page
 * index both follow this list.
 */
export function componentSections(component: Component): PageSection[] {
  const isButton = component._meta?.curie === "ds:global.component.button";
  const families =
    isButton && component.modifierFamilies?.edges
      ? buttonFamilies(component)
      : [];
  const { shown: showsAnatomy } = anatomyRelations(component);
  return [
    ...(isButton ? [{ id: "example", title: "Example" }] : []),
    ...(families.length ? [{ id: "variants", title: "Variants" }] : []),
    ...(component.usage ? [{ id: "usage", title: "Usage" }] : []),
    ...(component.guidelines
      ? [{ id: "guidelines", title: "Guidelines" }]
      : []),
    ...(showsAnatomy ? [{ id: "anatomy", title: "Anatomy" }] : []),
    { id: "component-entity-properties", title: "Properties" },
    { id: "component-entity-relations", title: "Relations" },
    ...(component.decisionLog ? [{ id: "changes", title: "Changes" }] : []),
  ];
}

/** The entity route's in-page index, for the side navigation. */
export const componentContents: PageContents = {
  query: componentEntityQueryNode,
  variables: componentEntityVariables,
  sections: (data) => {
    const component = (data as ComponentEntityQuery["response"] | undefined)
      ?.component;
    return component ? componentSections(component) : [];
  },
};
