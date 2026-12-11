declare module "commonmark-spec" {
  /** One example of the CommonMark specification. */
  export type SpecExample = {
    readonly markdown: string;
    readonly html: string;
    readonly section: string;
    readonly number: number;
  };

  /** Every example of the specification, in order. */
  export const tests: readonly SpecExample[];
}
