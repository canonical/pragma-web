// Type-checked by svelte-check, never run: each rejection sits beside the
// nearest value that `PathValue` accepts.
import type { PathValue } from "./types.js";

type Nested = {
  address?: { city?: string };
  contacts?: { email: string }[];
};

"London" satisfies PathValue<Nested, "address.city">;
// @ts-expect-error: the value at address.city is a string
3 satisfies PathValue<Nested, "address.city">;

"ada@example.com" satisfies PathValue<Nested, "contacts.0.email">;
// @ts-expect-error: the value at contacts.0.email is a string
true satisfies PathValue<Nested, "contacts.0.email">;
