/** Whether every segment of `pathname` decodes, so the router can match it. */
export default function isRoutable(pathname: string): boolean {
  try {
    decodeURIComponent(pathname);
    return true;
  } catch {
    return false;
  }
}
