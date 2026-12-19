import type { LanguageFn } from "highlight.js";

// bundle.mjs swaps this file in for languages.ts. A classic script cannot
// import a module from disk, so each grammar is a script beside the bundle.
declare const DESK_LANGUAGES: string[];
const base = new URL(
  "languages/",
  (document.currentScript as HTMLScriptElement | null)?.src || document.baseURI,
);
const loaded = window as { PragmaDeskLanguages?: Record<string, LanguageFn> };
export const languages = Object.fromEntries(
  DESK_LANGUAGES.map((name) => [
    name,
    () =>
      new Promise<{ default: LanguageFn }>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = new URL(name + ".js", base).href;
        script.onload = () => {
          const grammar = loaded.PragmaDeskLanguages?.[name];
          if (grammar) resolve({ default: grammar });
          else reject(Error("No grammar in " + script.src));
        };
        script.onerror = reject;
        document.head.append(script);
      }),
  ]),
);
