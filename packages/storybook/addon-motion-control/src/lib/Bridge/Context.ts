import { createContext } from "react";

/** Whether a bridge is already round this part of the story: one inside it then does nothing of its own. */
const Context = createContext(false);

export default Context;
