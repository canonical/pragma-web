import { createContext } from "react";
import type { MotionDefaults } from "./types.js";

/** What every scene below a `MotionProvider` takes when its own props leave it out: nothing, outside one. */
const Context = createContext<MotionDefaults>({});

export default Context;
