/**
 * The published surface as one classic script: it puts the exports of the package on `globalThis.Motion`, for a
 * page that cannot import modules, such as a single self-contained HTML file.
 */
import * as Motion from "./index.js";

(globalThis as { Motion?: typeof Motion }).Motion = Motion;
