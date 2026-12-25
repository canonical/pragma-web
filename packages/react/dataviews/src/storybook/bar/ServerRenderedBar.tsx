import {
  createArraySource,
  createDataViewsProvider,
  createRequestNavigation,
} from "@canonical/dataviews-core";
import {
  barMachineCollection,
  barMachines,
} from "@canonical/dataviews-core/testing";
import { type ReactElement, useCallback, useState } from "react";
import { renderToString } from "react-dom/server";
import DataViewsQueryBar from "../../lib/pattern/DataViews/common/controls/DataViewsQueryBar/DataViewsQueryBar.js";
import DataViews from "../../lib/pattern/DataViews/Provider.js";
import "../noScripts.css";
import pickStoryWords from "../pickStoryWords.js";
import followInFrame from "./followInFrame.js";
import type { ServerRenderedBarProps } from "./types.js";

/**
 * Follow, within the frame, every link and form of the server's markup
 * inside `element`: one listener each on the element, which keeps no role of
 * its own, so the links and forms keep theirs. The ref's cleanup removes them.
 *
 * @note Impure: listens on the element and navigates the frame.
 */
const followWithinFrame = (element: HTMLDivElement): (() => void) => {
  const onClick = (event: MouseEvent) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>(
      "a[href]",
    );
    if (link === null) return;
    event.preventDefault();
    followInFrame(new URL(link.href).search);
  };
  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    const params = new URLSearchParams();
    for (const [key, value] of data) params.append(key, String(value));
    followInFrame(`?${params.toString()}`);
  };
  element.addEventListener("click", onClick);
  element.addEventListener("submit", onSubmit);
  return () => {
    element.removeEventListener("click", onClick);
    element.removeEventListener("submit", onSubmit);
  };
};

/**
 * The bar's server markup over the machines, at an address or in memory, in
 * the story's words. A followed link or a submitted form renders, within the
 * frame, the page it leads to. Story-only.
 */
export default function ServerRenderedBar({
  href,
  inlineSize,
  messages,
  ...args
}: ServerRenderedBarProps): ReactElement {
  const words = pickStoryWords({ messages });
  const [markup] = useState(() => {
    const provider = createDataViewsProvider({
      collection: barMachineCollection,
      source: createArraySource({
        rows: barMachines,
        collection: barMachineCollection,
        searchFields: ["hostname"],
      }),
      ...(href === undefined
        ? { initialState: { query: "status=deployed&q=web" } }
        : { navigation: createRequestNavigation({ url: href }) }),
    });
    return renderToString(
      <DataViews provider={provider} {...words}>
        <DataViewsQueryBar {...args} />
      </DataViews>,
    );
  });
  // The server's markup, parsed as a browser parses a page and moved in:
  // React keeps no children here, so it never touches them.
  const place = useCallback(
    (element: HTMLDivElement) => {
      const page = new DOMParser().parseFromString(markup, "text/html");
      element.replaceChildren(...page.body.childNodes);
      return followWithinFrame(element);
    },
    [markup],
  );
  return (
    <div
      ref={place}
      className="no-scripts"
      style={inlineSize === undefined ? undefined : { inlineSize }}
    />
  );
}
