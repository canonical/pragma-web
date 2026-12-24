/** What a consumer's build holds. */
export type Bundled = {
  /** The modules bundled, those of this package from the package root. */
  readonly modules: readonly string[];
  /** The modules imported and left outside the bundle. */
  readonly outside: readonly string[];
};
