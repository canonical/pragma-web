import {
  type ComponentType,
  type LazyExoticComponent,
  lazy,
  type ReactElement,
  type ReactNode,
  Suspense,
  useState,
} from "react";
import readPartRegistry from "./readPartRegistry.js";
import type { DeferPartOptions, DeferredPart, PartLoader } from "./types.js";

/** One part's load, as its view reads it. */
type PartState<TProps extends object> = {
  /** The part's component; undefined until the load settles, null if it failed. */
  loaded: ComponentType<TProps> | null | undefined;
  /** The lazy wrapper a part drawn before its code loaded renders. */
  Lazy: LazyExoticComponent<ComponentType<TProps>>;
  fallback: ReactNode | ((props: TProps) => ReactNode);
};

/**
 * Draws a deferred part: at once when its code loaded before this part was
 * first drawn, else through its lazy wrapper, which it keeps, so the code
 * arriving never remounts it.
 */
function DeferredPartView<TProps extends object>({
  part,
  props,
}: {
  part: PartState<TProps>;
  props: TProps;
}): ReactElement {
  const [isDirect] = useState(() => part.loaded !== undefined);
  const { loaded: Loaded, Lazy, fallback } = part;
  const drawn = typeof fallback === "function" ? fallback(props) : fallback;
  if (Loaded === null) return <>{drawn}</>;
  return (
    <Suspense fallback={drawn}>
      {isDirect && Loaded ? <Loaded {...props} /> : <Lazy {...props} />}
    </Suspense>
  );
}

/**
 * A part whose code loads after hydration, in a chunk of its own. Render it
 * only once hydrated: the server and the hydrating render never reach it,
 * so they cannot differ. It draws its fallback until the code loads, and
 * keeps drawing it if the load fails. The first render starts the load,
 * as does `load`; the two share it.
 *
 * @param load - Imports the part's module and answers its component.
 * @param options - The part's name, and its fallback, the markup the
 * part's place holds, or a function drawing it from the part's props.
 * @returns The part, with its `load` and `isLoaded`.
 * @note Impure: registers the part in the page's shared registry.
 */
export default function deferPart<TProps extends object>(
  load: PartLoader<TProps>,
  { name, fallback = null }: DeferPartOptions<TProps>,
): DeferredPart<TProps> {
  const registry = readPartRegistry();
  let pending: Promise<void> | undefined;
  // Each reset starts a new generation: a load from an older one settles
  // into nothing.
  let generation = 0;

  // @note Impure: starts the import once, behind the registry's gate.
  const start = (): Promise<void> => {
    const current = generation;
    const settle = (loaded: ComponentType<TProps> | null): void => {
      if (current === generation) part.loaded = loaded;
    };
    pending ??= (registry.gate ?? Promise.resolve()).then(load).then(
      (component) => settle(component),
      () => settle(null),
    );
    return pending;
  };
  const makeLazy = (): LazyExoticComponent<ComponentType<TProps>> =>
    lazy(() =>
      start().then(() => ({
        default:
          part.loaded ??
          ((props: TProps) =>
            typeof fallback === "function" ? fallback(props) : fallback),
      })),
    );
  const part: PartState<TProps> = {
    loaded: undefined,
    Lazy: makeLazy(),
    fallback,
  };
  registry.parts.add({
    load: start,
    reset: () => {
      generation += 1;
      part.loaded = undefined;
      pending = undefined;
      part.Lazy = makeLazy();
    },
  });

  return Object.assign(
    (props: TProps): ReactElement => (
      <DeferredPartView part={part} props={props} />
    ),
    {
      displayName: `Deferred(${name})`,
      load: start,
      isLoaded: () => part.loaded !== undefined,
    },
  );
}
