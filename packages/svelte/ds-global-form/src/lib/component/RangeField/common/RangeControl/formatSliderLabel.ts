/**
 * Builds a fallback accessible name for a range slider from the control's
 * `name`, stripping wire-encoding prefixes (`n:`, `b:`, `i:`), array markers
 * (`[]`) and trailing suffixes (`/...`) so internal syntax never leaks into the
 * accessible name.
 * @note Pure.
 */
export default function formatSliderLabel(name?: string | null): string {
  const cleaned = (name ?? "")
    .replace(/^[nbi]:/, "")
    .replace(/\/.*$/, "")
    .replace(/\[\]/g, "")
    .trim();
  return cleaned ? `${cleaned} (slider)` : "Slider";
}
