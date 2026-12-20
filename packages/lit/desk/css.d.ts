declare module "*.css?inline" {
  const styles: string;
  export default styles;
}
declare module "*.css" {}
interface ImportMeta {
  glob<T>(pattern: string, options: object): Record<string, T>;
}
declare module "*.yaml?raw" {
  const text: string;
  export default text;
}
