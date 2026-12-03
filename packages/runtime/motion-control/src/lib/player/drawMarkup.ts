import type { Drawing } from "./types.js";

const escapeAttribute = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * Draws markup to pixels, without any library: the markup is set inside an SVG image with the page's style
 * rules beside it, the browser draws the image, and the pixels are read back from a canvas.
 *
 * An image may load nothing from outside itself, so a font or a picture the rules fetch from elsewhere is not
 * drawn; text then shows in a font the browser already has.
 *
 * @param drawing - The markup, the rules, the size, and the root's attributes.
 * @returns The pixels, four bytes each: red, green, blue, alpha.
 * @throws When the browser gives no canvas to draw on, or cannot read the image.
 * @note Impure: it creates an image and a canvas.
 */
export default async function drawMarkup(
  drawing: Drawing,
): Promise<Uint8ClampedArray> {
  const { markup, styles, width, height } = drawing;
  const attributes = Object.entries(drawing.root ?? {})
    .map(([name, value]) => ` ${name}="${escapeAttribute(value)}"`)
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"${attributes}><style><![CDATA[${styles.replaceAll("]]>", "]] >")}]]></style><foreignObject width="100%" height="100%">${markup}</foreignObject></svg>`;
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context === null) {
    throw new Error("motion: this browser gives no canvas to draw on.");
  }
  // A GIF picture has no see-through pixels here, so whatever the markup leaves bare is white, not black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return context.getImageData(0, 0, width, height).data;
}
