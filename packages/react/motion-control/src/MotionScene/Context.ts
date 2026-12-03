import { createContext } from "react";
import type { SceneFrames } from "./types.js";

const Context = createContext<SceneFrames>({ current: "", used: new Set() });

export default Context;
