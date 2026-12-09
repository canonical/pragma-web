import type { EntityHeader_component$key } from "#relay/__generated__/EntityHeader_component.graphql.js";
import type { RelatedNode } from "../ComponentEntityPage/relatedNodes.js";

export interface EntityHeaderProps {
  /** Additional CSS class names. */
  className?: string;
  /** Fragment ref of the component whose identity this header renders. */
  readonly component: EntityHeader_component$key;
  /** The components this one specializes (graph `inheritsFroms`), linked. */
  readonly specializes?: readonly RelatedNode[];
}
