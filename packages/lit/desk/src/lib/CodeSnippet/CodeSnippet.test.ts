import { afterEach, expect, it, vi } from "vitest";
import "./CodeSnippet.js";
import { grammar } from "./highlight.js";
import { languages } from "./languages.js";

afterEach(() => document.body.replaceChildren());

const code = (el: Element) => el.shadowRoot?.querySelector("code");

it("shows the authored text plain, then coloured once its grammar loads", async () => {
  const request = vi.spyOn(languages, "json");
  const el = document.createElement("desk-code-snippet");
  el.innerHTML =
    '<pre><code class="language-json">{ "tier": "apps", "open": true }\n</code></pre>';
  document.body.append(el);
  await el.updateComplete;
  expect(code(el)?.textContent).toBe('{ "tier": "apps", "open": true }');
  expect(code(el)?.children).toHaveLength(0);
  await vi.waitFor(() =>
    expect(code(el)?.querySelector(".hljs-attr")?.textContent).toBe('"tier"'),
  );
  expect(code(el)?.textContent).toBe('{ "tier": "apps", "open": true }');

  const second = document.createElement("desk-code-snippet");
  second.language = "json";
  second.code = "[1]";
  document.body.append(second);
  await second.updateComplete;
  expect(code(second)?.querySelector(".hljs-number")?.textContent).toBe("1");
  expect(request).toHaveBeenCalledTimes(1);
});

it("escapes markup in the source and follows edits", async () => {
  const el = document.createElement("desk-code-snippet");
  el.language = "html";
  el.textContent = "<img src=x onerror=alert(1)>";
  document.body.append(el);
  await vi.waitFor(() =>
    expect(code(el)?.querySelector(".hljs-name")?.textContent).toBe("img"),
  );
  expect(code(el)?.querySelector("img")).toBeNull();
  el.textContent = "<p>Later</p>";
  await vi.waitFor(() =>
    expect(code(el)?.querySelector(".hljs-name")?.textContent).toBe("p"),
  );
});

it("reads bare text, names the file and copies the source", async () => {
  const writeText = vi.fn(async (_text: string) => {});
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const el = document.createElement("desk-code-snippet");
  el.setAttribute("filename", "src/pages.json");
  el.textContent = '\n{ "open": true }\n';
  document.body.append(el);
  await vi.waitFor(() =>
    expect(code(el)?.querySelector(".hljs-literal")?.textContent).toBe("true"),
  );
  expect(el.shadowRoot?.querySelector("header")?.textContent).toBe(
    "src/pages.json",
  );
  const button = el.shadowRoot?.querySelector("button");
  button?.click();
  await vi.waitFor(() => expect(button?.textContent).toBe("Copied"));
  expect(writeText).toHaveBeenCalledWith('{ "open": true }');
  vi.unstubAllGlobals();
});

it("numbers the lines beside the source, outside the copied text", async () => {
  const el = document.createElement("desk-code-snippet");
  el.toggleAttribute("line-numbers", true);
  el.code = "one\ntwo\nthree";
  document.body.append(el);
  await el.updateComplete;
  const lines = el.shadowRoot?.querySelector(".lines");
  expect(lines?.textContent).toBe("1\n2\n3\n");
  expect(lines?.getAttribute("aria-hidden")).toBe("true");
  expect(code(el)?.textContent).toBe("one\ntwo\nthree");
});

it("leaves an unknown language plain", async () => {
  const el = document.createElement("desk-code-snippet");
  el.language = "klingon";
  el.code = "<b>nuqneH</b>";
  document.body.append(el);
  await el.updateComplete;
  expect(code(el)?.textContent).toBe("<b>nuqneH</b>");
  expect(code(el)?.children).toHaveLength(0);
});

it("offers every grammar under its own name and its aliases", async () => {
  expect(grammar(" TSX ")).toBe("typescript");
  expect(grammar("toml")).toBe("ini");
  for (const [name, request] of Object.entries(languages)) {
    expect(grammar(name)).toBe(name);
    expect((await request()).default).toBeTypeOf("function");
  }
});
