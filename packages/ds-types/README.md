# @canonical/ds-types

TypeScript types for modifier families and component props in the Pragma design system.

## Installation

```bash
bun add @canonical/ds-types
```

## Modifier Families

A modifier family is a set of related visual variants that components can support. Instead of accepting arbitrary strings for appearance props, components use modifier family types to ensure type safety and enable IDE autocomplete.

`MODIFIER_FAMILIES` lists every modifier family of the global tier in the design-system graph, keyed by the family's name, each with its modifiers in the graph's `ds:sort` order. Names and values are the snake-case segment of their IRI: `ds:global.modifier.in_progress` is `in_progress`. A modifier with no `ds:sort` follows the sorted ones, in the order the family lists it. The families include:

- **severity**: `information`, `warning`, `error`
- **lifecycle**: `planned`, `in_progress`, `completed`, `failed`
- **emphasis**: `muted`, `highlighted`, `branded`
- **importance**: `primary`, `secondary`, `tertiary`

Families of an application or pattern tier, such as the DataViews Condition family, are not listed: the package that implements them declares them.

## Usage

Import the `ModifierFamily` type helper and use it to constrain props:

```typescript
import type { ModifierFamily } from "@canonical/ds-types";

interface BadgeProps {
  severity?: ModifierFamily<"severity">;
}
```

The `ModifierFamily<"severity">` type resolves to the union `"information" | "warning" | "error"`. TypeScript will reject invalid values at compile time.

## Runtime Constants

The same values are available as runtime constants for cases where you need to iterate over options or validate user input:

```typescript
import { MODIFIER_FAMILIES } from "@canonical/ds-types";

const isSeverity = (value: string): value is ModifierFamily<"severity"> =>
  MODIFIER_FAMILIES.severity.includes(value as ModifierFamily<"severity">);
```

## Generating the constants

`src/modifierFamilies/constants.ts` is generated from the published `@canonical/design-system` data, which this package pins as a development dependency. After bumping that pin, regenerate it:

```bash
bun run generate:modifier-families
```

`bun run check` fails while the checked-in file differs from the data.

## Design System Ontology

The modifier families defined in this package derive from the [Design System Ontology](https://github.com/canonical/pragma-core/tree/main/packages/semantics/design-system). The ontology provides the authoritative specification for which modifiers exist and their semantic meaning. Changes to modifier families originate in the graph and reach this package through the generator.
