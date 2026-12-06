import type { ComponentProps } from "react";
import type { EntitySection } from "../../types.js";

type EntitySectionsOwnProps = {
  /** The thing's IRI, given to each section. */
  readonly uri: string;
  /** The sections, in their order. */
  readonly sections: readonly EntitySection[];
};

export type EntitySectionsProps = EntitySectionsOwnProps &
  Omit<ComponentProps<"div">, keyof EntitySectionsOwnProps>;
