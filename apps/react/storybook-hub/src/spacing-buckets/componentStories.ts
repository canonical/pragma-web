import { composeStories } from "@storybook/react-vite";
import * as sideNavigationStories from "../../../../../packages/react/ds-app/src/lib/SideNavigation/SideNavigation.stories.js";
import * as accordionStories from "../../../../../packages/react/ds-global/src/lib/component/Accordion/Accordion.stories.js";

export const { MAAS: MAASNavigation, Collapsed: CollapsedMAASNavigation } =
  composeStories(sideNavigationStories);

export const { Default: AccordionExample, SingleItem: SingleItemAccordion } =
  composeStories(accordionStories);
