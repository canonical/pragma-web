import * as files from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import * as core from "@canonical/dataviews-core";
import * as bindings from "@canonical/dataviews-core/bindings";
import * as focus from "@canonical/dataviews-core/focus";
import * as virtualization from "@canonical/dataviews-core/virtualization";
import { SERVER_PAGE } from "./buildServerPage.js";
import type { PageSetup } from "./renderPage.js";

/** The one core, the page's: the server's half reads the same providers. */
const SHARED: Readonly<Record<string, object>> = {
  "@canonical/dataviews-core": core,
  "@canonical/dataviews-core/bindings": bindings,
  "@canonical/dataviews-core/focus": focus,
  "@canonical/dataviews-core/virtualization": virtualization,
};

const requireBuiltIn = createRequire(import.meta.url);

type ServerPage = (setup: PageSetup) => string;

let loaded: ServerPage | undefined;

/** Load the server's half once, in a realm of its own: this one has a DOM. */
const load = (): ServerPage => {
  const module: { exports: ServerPage | undefined } = { exports: undefined };
  vm.runInNewContext(files.readFileSync(SERVER_PAGE, "utf8"), {
    module,
    require: (id: string) => SHARED[id] ?? requireBuiltIn(id),
    process,
    console,
    URL,
    Buffer,
    TextEncoder,
    setTimeout,
    queueMicrotask,
  });
  const page = module.exports;
  if (page === undefined) {
    throw new Error("the server's half of the test page was not built");
  }
  return page;
};

/**
 * Draw a scenario's page on a server: Lit's own server rendering, with no
 * DOM and no element connected, over the very provider the page then reads.
 *
 * @param setup - The page a scenario asks for.
 * @returns The page's markup, with each element's declarative shadow root.
 * @note Impure: reads the built server half from the file system, once.
 */
export default function renderOnServer(setup: PageSetup): string {
  loaded ??= load();
  return loaded(setup);
}
