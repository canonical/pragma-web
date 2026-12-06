import { createContext } from "react";
import type { ProjectionOverrides } from "./types.js";

/** The overrides in force: none, unless a `Prism` provider passes some. */
const PrismContext = createContext<ProjectionOverrides>({});

export default PrismContext;
