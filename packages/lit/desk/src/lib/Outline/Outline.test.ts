import { afterEach, expect, it } from "vitest";
import "./Outline.js";

afterEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
});

it("follows explicit anchors on article replacement", async () => {
  const article = document.createElement("main");
  article.id = "notes";
  article.innerHTML = "<h2 id='chapter'>Chapter</h2><h3>Untitled</h3>";
  const el = document.createElement("desk-outline");
  el.htmlFor = article.id;
  document.body.append(article, el);
  await el.updateComplete;
  expect(el.shadowRoot?.querySelector("a")?.getAttribute("href")).toBe(
    "#chapter",
  );
  el.hrefFor = (id) => "#/doc~" + id;
  article.innerHTML = "<h2 id='book'>Book</h2>";
  await new Promise((r) => setTimeout(r, 10));
  expect(el.shadowRoot?.querySelector("a")?.getAttribute("href")).toBe(
    "#/doc~book",
  );
});
