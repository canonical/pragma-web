import { type ReactElement, useLayoutEffect } from "react";
import { useLazyLoadQuery } from "react-relay";
import { type PrismSearchQuery, prismSearchQuery } from "../graphql/index.js";
import { useProjection } from "../projection/index.js";
import { Row } from "../Row/index.js";
import type { ThingOptionProps, ThingOptionsProps } from "./types.js";

const componentCssClassName = "prism-command-palette";

function ThingOption({
  node,
  id,
  selected,
  onChoose,
}: ThingOptionProps): ReactElement {
  const { uri, home } = useProjection(node, "row");

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the combobox owns the keyboard; an option is chosen with the arrow keys and Enter
    <div
      aria-disabled={home === undefined ? true : undefined}
      aria-selected={selected}
      className={`${componentCssClassName}-option`}
      id={id}
      onClick={() => {
        if (home !== undefined) onChoose(home, uri);
      }}
      role="option"
      tabIndex={-1}
    >
      <Row linked={false} node={node} />
    </div>
  );
}

/**
 * The palette's things: the options after the lenses, one row each. A thing
 * whose class has no home route is listed but cannot be chosen.
 */
export default function ThingOptions({
  variables,
  start,
  active,
  optionId,
  onCount,
  onChoose,
}: ThingOptionsProps): ReactElement {
  const { search } = useLazyLoadQuery<PrismSearchQuery>(
    prismSearchQuery,
    variables,
  );
  const count = search.edges.length;

  // Before the browser paints, so the arrow keys never meet a list longer
  // than the palette knows about. The palette is never open on the server.
  useLayoutEffect(() => {
    onCount(count);
  }, [count, onCount]);

  useLayoutEffect(() => () => onCount(0), [onCount]);

  return (
    <>
      {search.edges.map(({ node }, index) => (
        <ThingOption
          id={optionId(start + index)}
          key={node.uri}
          node={node}
          onChoose={onChoose}
          selected={start + index === active}
        />
      ))}
    </>
  );
}
