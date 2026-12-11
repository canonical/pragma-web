import { Fragment, type ReactElement } from "react";

/**
 * The detail page's h1. A qualified name such as
 * `SideNavigation.SecondaryNavigation` breaks after its dots when it is wider
 * than the title column; `<wbr>` adds no text, so the accessible name and the
 * text content stay the name. A segment that is still too wide falls back to
 * `overflow-wrap: anywhere` in the stylesheet.
 */
const EntityTitle = ({ title }: { readonly title: string }): ReactElement => {
  const segments = title.split(".");
  const last = segments.length - 1;

  return (
    <h1 id="component-entity-title">
      {segments.map((segment, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the segments never reorder
        <Fragment key={index}>
          {index < last ? `${segment}.` : segment}
          {index < last && <wbr />}
        </Fragment>
      ))}
    </h1>
  );
};

export default EntityTitle;
