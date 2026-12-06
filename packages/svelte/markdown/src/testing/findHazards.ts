/** What in a live DOM could run code or leave the page. */
export default function findHazards(container: Element): string[] {
  const hazards: string[] = [];
  for (const element of container.querySelectorAll("*")) {
    const tag = element.tagName.toLowerCase();
    if (/^(script|iframe|object|embed|style|form|svg|math)$/.test(tag)) {
      hazards.push(`<${tag}>`);
    }
    for (const { name, value } of element.attributes) {
      if (/^on/i.test(name) || name === "style" || name === "srcdoc") {
        hazards.push(`${name} on <${tag}>`);
      }
      if (/^\s*(javascript|vbscript|data):/i.test(value)) {
        hazards.push(`${name}="${value}"`);
      }
      if (/^(id|name)$/.test(name) && !value.includes("-")) {
        hazards.push(`${name}="${value}" on <${tag}>`);
      }
    }
  }
  return hazards;
}
