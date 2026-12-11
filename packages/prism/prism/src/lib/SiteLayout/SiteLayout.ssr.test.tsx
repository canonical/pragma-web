import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SiteLayout from "./SiteLayout.js";

describe("SiteLayout", () => {
  it("renders the skip link, the navigation, the header and the page on the intrinsic grid", () => {
    const html = renderToString(
      <SiteLayout
        className="site"
        header={<p>Band</p>}
        navigation={<nav>N</nav>}
      >
        <h1>Page</h1>
      </SiteLayout>,
    );

    expect(html).toContain('class="prism-site-layout site"');
    expect(html).toContain(
      '<a class="prism-site-layout-skip" href="#prism-canvas">',
    );
    expect(html).toContain(
      '<div class="prism-site-layout-navigation"><nav>N</nav></div>',
    );
    expect(html).toContain(
      '<div class="prism-site-layout-header"><p>Band</p></div>',
    );
    expect(html).toContain(
      '<main class="prism-site-layout-page grid intrinsic" id="prism-canvas" tabindex="-1"><h1>Page</h1></main>',
    );
  });

  it("leaves the header out when there is none", () => {
    const html = renderToString(<SiteLayout navigation={null} />);

    expect(html).not.toContain("prism-site-layout-header");
  });
});
