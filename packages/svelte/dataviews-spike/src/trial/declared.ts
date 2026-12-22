import type { Snippet } from "svelte";
import { createContext } from "svelte";

/** One column a `Column` child declares. */
export type Declared = {
  readonly field: string;
  readonly header: string | Snippet | undefined;
  // biome-ignore lint/suspicious/noExplicitAny: each column's own types
  readonly cell: Snippet<[any]> | undefined;
};

export const [getDeclared, setDeclared] = createContext<{
  readonly register: (id: string, column: Declared) => () => void;
}>();
