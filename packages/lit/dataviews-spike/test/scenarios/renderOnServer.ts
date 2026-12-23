import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import * as core from "@canonical/dataviews-core";
import * as bindings from "@canonical/dataviews-core/bindings";
import * as focus from "@canonical/dataviews-core/focus";
import type { Setup } from "./renderParts.js";

const SHARED: Readonly<Record<string, object>> = {
  "@canonical/dataviews-core": core,
  "@canonical/dataviews-core/bindings": bindings,
  "@canonical/dataviews-core/focus": focus,
};
const requireBuiltIn = createRequire("/");

type Render = (setup: Setup) => string;

const load = (): Render => {
  const module: { exports: Render | undefined } = { exports: undefined };
  vm.runInNewContext(readFileSync("dist/scenarios/server.cjs", "utf8"), {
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
  if (module.exports === undefined) {
    throw new Error("the server's half was not built");
  }
  return module.exports;
};

/** The server's page, drawn in a realm of its own: this one has a DOM. */
const renderOnServer = load();

export default renderOnServer;
