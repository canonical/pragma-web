declare module "*.css?inline" {
  const styles: string;
  export default styles;
}

declare module "*.css" {}

declare module "*?server" {
  /** The markup a server sends for each page the module draws, by name. */
  const markup: Readonly<Record<string, string>>;
  export default markup;
}
