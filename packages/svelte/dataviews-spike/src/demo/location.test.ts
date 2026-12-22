import { createPlatformLocation } from "@canonical/dataviews-core";
import { createNavigationAdapter } from "@canonical/router-core";
import { describe, expect, it } from "vitest";

/** The Navigation API as a browser has it: `navigate` fires before the move. */
const createBrowser = () => {
  let listener = (_event: never): void => {};
  const browser = {
    location: { href: "http://localhost/?kind=layout" },
    navigation: {
      currentEntry: null,
      navigate: () => undefined,
      addEventListener: (_type: string, next: typeof listener) => {
        listener = next;
      },
      removeEventListener: () => {},
    },
  };
  const goBack = (url: string) => {
    (listener as (event: unknown) => void)({
      canIntercept: true,
      hashChange: false,
      downloadRequest: null,
      destination: { url },
      intercept: () => {},
    });
    browser.location.href = url;
  };
  return { browser, goBack };
};

describe("createPlatformLocation over the Navigation API", () => {
  // It fails today: the adapter hands the destination over, and the location
  // reads the address again, which still names the page being left.
  it.fails("reads where Back goes when it is notified", () => {
    const { browser, goBack } = createBrowser();
    const location = createPlatformLocation(createNavigationAdapter(browser));
    const read: string[] = [];
    location.subscribe(() => read.push(location.read().toString()));
    goBack("http://localhost/");
    expect(read).toEqual([""]);
  });
});
