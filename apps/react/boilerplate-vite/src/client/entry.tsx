// The stylesheet comes first, before every component import below. CSS is
// emitted in the order the bundler evaluates the modules that import it, so
// a component imported earlier would put its own rules — and its own
// `@layer` blocks — ahead of the design system's layer statement, and the
// layer order a browser applies is the one it reads first. Keeping this line
// at the top is what makes the built stylesheet deterministic.
import "../styles/index.css";
import hydrateApp from "./hydrateApp.js";
import readInitialData from "./readInitialData.js";

const container = document.getElementById("root");
if (!container) throw new Error('Root element "#root" not found');

hydrateApp(container, readInitialData(window));
