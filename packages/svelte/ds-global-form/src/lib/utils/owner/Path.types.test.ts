// Type-checked by svelte-check, never run: each rejection sits beside the
// nearest name that `Path` accepts.
import type { Path } from "./types.js";

type Nested = {
  name?: string;
  address?: { city?: string; zip?: string };
  contacts?: { email: string }[];
};

"address.city" satisfies Path<Nested>;
// @ts-expect-error: "address.country" is not a path of Nested
"address.country" satisfies Path<Nested>;

"contacts.0.email" satisfies Path<Nested>;
// @ts-expect-error: an array index is a number
"contacts.first.email" satisfies Path<Nested>;
