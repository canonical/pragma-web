import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { square } from "../../../testing/fixtures.js";
import { Icon, SearchIcon, UserIcon } from "../../component/Icon/index.js";
import IconProvider from "./Provider.js";

describe("IconProvider SSR", () => {
  it("stamps each icon once in the server markup", () => {
    const html = renderToString(
      <IconProvider>
        <Icon icon="user">{square}</Icon>
        <UserIcon />
        <SearchIcon />
        <UserIcon />
        <SearchIcon />
      </IconProvider>,
    );
    expect(html.match(/<symbol id="[^"]+"/g)).toEqual([
      '<symbol id="ds-icon-user"',
      '<symbol id="ds-icon-search"',
    ]);
    expect(html.match(/<use href="#ds-icon-user">/g)).toHaveLength(3);
    expect(html.match(/<use href="#ds-icon-search">/g)).toHaveLength(2);
  });

  it("renders no element of its own", () => {
    expect(renderToString(<IconProvider>text</IconProvider>)).toBe("text");
  });
});
