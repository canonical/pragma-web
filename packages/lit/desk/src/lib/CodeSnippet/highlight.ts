import hljs from "highlight.js/lib/core";
import { languages } from "./languages.js";

const aliases: Record<string, string> = {
  "c++": "cpp",
  cjs: "javascript",
  console: "shell",
  docker: "dockerfile",
  golang: "go",
  gql: "graphql",
  h: "c",
  hpp: "cpp",
  html: "xml",
  js: "javascript",
  jsx: "javascript",
  md: "markdown",
  mjs: "javascript",
  patch: "diff",
  py: "python",
  rb: "ruby",
  rs: "rust",
  sh: "bash",
  svg: "xml",
  toml: "ini",
  ts: "typescript",
  tsx: "typescript",
  yml: "yaml",
  zsh: "bash",
};
const requests = new Map<string, Promise<boolean>>();

/** The grammar an authored language name refers to, or "" when none is offered. */
export function grammar(language: string) {
  const name = language.trim().toLowerCase();
  const known = aliases[name] ?? name;
  return Object.hasOwn(languages, known) ? known : "";
}

/** Fetch a grammar once. A failed request resolves to false and is not retried. */
export function load(name: string) {
  let request = requests.get(name);
  if (!request) {
    request = languages[name]().then(
      (module) => {
        hljs.registerLanguage(name, module.default);
        return true;
      },
      () => false,
    );
    requests.set(name, request);
  }
  return request;
}

/** Escaped markup for a loaded grammar, or undefined while it is not loaded. */
export function highlight(code: string, name: string) {
  return hljs.getLanguage(name)
    ? hljs.highlight(code, { language: name, ignoreIllegals: true }).value
    : undefined;
}
