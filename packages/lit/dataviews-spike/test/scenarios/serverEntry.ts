import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import connectDataViews from "../../src/lib/server.js";
import renderParts, { type Setup } from "./renderParts.js";

connectDataViews();

export default (setup: Setup): string =>
  collectResultSync(render(renderParts(setup)));
