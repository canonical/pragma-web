import type { DeskItem } from "../Menu/types.js";
export interface SearchResult {
  label: string;
  url: string;
  description?: string;
  path?: string[];
}
export type SearchProvider = (
  query: string,
  options: { signal: AbortSignal },
) => Promise<SearchResult[]>;
export interface SearchProps {
  items: DeskItem[];
  htmlFor: string;
  provider?: SearchProvider;
  placeholder: string;
  base: string;
}
