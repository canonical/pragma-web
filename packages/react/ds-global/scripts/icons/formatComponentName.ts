/** Names the component of an icon: `"arrow-down"` → `"ArrowDownIcon"`. */
export default function formatComponentName(iconName: string): string {
  const pascal = iconName
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
  return `${pascal}Icon`;
}
