declare module "*.css?inline" {
  const styles: string;
  export default styles;
}

declare module "*.css" {}
