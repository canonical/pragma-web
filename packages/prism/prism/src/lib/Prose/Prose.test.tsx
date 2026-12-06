import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  GraphSite,
  LinkedText,
  link,
  renderThing,
} from "../../testing/graph/index.js";
import type { TextProps } from "../Prism/index.js";
import Prose from "./Prose.js";

describe("Prose", () => {
  it("draws plain paragraphs without a site's text component, reading no markup", () => {
    render(
      <GraphSite>
        <Prose>
          {"Use a [link](ds:Link) and *not* <b>this</b>.\n\n  Then go on.  "}
        </Prose>
      </GraphSite>,
    );

    expect(
      screen
        .getAllByRole("paragraph")
        .map((paragraph) => paragraph.textContent),
    ).toEqual(["Use a [link](ds:Link) and *not* <b>this</b>.", "Then go on."]);
    expect(screen.queryByRole("link")).toBeNull();
    expect(document.querySelector("b")).toBeNull();
  });

  it("draws without a Relay environment or a router", () => {
    render(<Prose>Plain.</Prose>);

    expect(screen.getByRole("paragraph").textContent).toBe("Plain.");
  });

  it("hands the site's text component the text, untouched, and no mention yet", () => {
    const received: TextProps[] = [];
    const Spy = (props: TextProps) => {
      received.push(props);
      return <p>{props.text.length}</p>;
    };

    render(
      <GraphSite Text={Spy}>
        <Prose>{"See [it](ds:Link).\n\nMore."}</Prose>
      </GraphSite>,
    );

    expect(received.at(-1)).toEqual({
      text: "See [it](ds:Link).\n\nMore.",
      mentions: [],
    });
    expect(screen.getByRole("paragraph").textContent).toBe("25");
  });

  it("lets a site's text component draw a mentioned thing as its chip, with its own label", async () => {
    await renderThing(link.uri, (node) => (
      <LinkedText
        mentions={[{ uri: link.uri, curie: "ds:Link", node }]}
        text="Use a [link](ds:Link), not [these](ds:Tokens)."
      />
    ));

    expect(
      screen.getByRole("link", { name: "Link" }).getAttribute("href"),
    ).toBe(`/components/${encodeURIComponent(link.uri)}`);
    expect(screen.getByRole("paragraph").textContent).toBe(
      "Use a Link, not these.",
    );
  });
});
