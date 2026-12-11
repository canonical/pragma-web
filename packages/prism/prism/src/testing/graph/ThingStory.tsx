import type { ReactElement } from "react";
import type { ProjectionOverrides } from "../../lib/Prism/index.js";
import { GraphSite, Thing, type ThingProps } from "./GraphSite.js";

export interface ThingStoryProps {
  /** The thing's IRI, from the fixtures. */
  readonly id: string;
  /** What to draw with the thing. */
  readonly draw: ThingProps["children"];
  /** The site's replacements, for a story of an override. */
  readonly overrides?: ProjectionOverrides;
  /** The language of the page, for a story in a right-to-left one. */
  readonly lang?: string;
}

/**
 * One thing of the fixtures, drawn in the test site, as a story shows it.
 * With a right-to-left `lang`, the story's text runs right to left.
 */
export function ThingStory({
  id,
  draw,
  overrides,
  lang,
}: ThingStoryProps): ReactElement {
  return (
    <div dir={lang === "ar" ? "rtl" : undefined} lang={lang}>
      <GraphSite overrides={overrides}>
        <Thing id={id}>{draw}</Thing>
      </GraphSite>
    </div>
  );
}
