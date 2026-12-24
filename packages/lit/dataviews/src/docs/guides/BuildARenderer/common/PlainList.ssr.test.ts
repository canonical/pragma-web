import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import { createStoryProvider } from "../../../../../testing/index.js";
import "./PlainList.js";

describe("docs-plain-list on a server", () => {
  it("lists the rows a provider holds, in its declarative shadow root", () => {
    const markup = collectResultSync(
      render(
        html`<docs-plain-list
          label="Machines"
          .provider=${createStoryProvider({ query: "page=1&size=5" })}
          .nameRecord=${({ name }: { readonly name: string }) => name}
        ></docs-plain-list>`,
      ),
    );

    expect(markup).toMatch(
      /<docs-plain-list[^>]*><template shadowroot="open" shadowrootmode="open"/,
    );
    expect(markup).toContain('aria-label="Machines"');
    expect(markup.match(/<li>/g)).toHaveLength(5);
    expect(markup).toContain("alder.example.com");
  });
});
